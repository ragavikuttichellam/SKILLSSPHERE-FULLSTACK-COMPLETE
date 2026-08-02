const { User } = require('../models/User');
const { Course } = require('../models/Course');
const Enrollment = require('../models/Enrollment');
const Certificate = require('../models/Certificate');
const { Subscription } = require('../models/Subscription');
const Payment = require('../models/Payment');
const { getRazorpay } = require('../config/razorpay');
const { computeRefundAmount, computeNewPaymentStatus } = require('../utils/refundCalculator');
const { sendEmailBestEffort } = require('../utils/sendEmail');
const logger = require('../utils/logger');
const ApiResponse = require('../utils/ApiResponse');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');

// Escapes regex metacharacters in user-supplied search text. Without this,
// building `new RegExp(search, 'i')` directly from req.query.search lets a
// caller inject arbitrary regex — at best breaking normal searches containing
// '.', '*', '(' etc., at worst a catastrophic-backtracking pattern that hangs
// the event loop evaluating it against every document (ReDoS).
function escapeRegex(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

const getStats = asyncHandler(async (req, res) => {
  const [users, courses, enrollments, paymentsAgg] = await Promise.all([
    User.countDocuments(),
    Course.countDocuments(),
    Enrollment.countDocuments(),
    Payment.aggregate([{ $match: { status: 'paid' } }, { $group: { _id: null, total: { $sum: '$amount' } } }]),
  ]);
  const revenue = paymentsAgg[0]?.total || 0;
  res.status(200).json(new ApiResponse(200, { users, courses, enrollments, revenue }));
});

const getPendingCourses = asyncHandler(async (req, res) => {
  const courses = await Course.find({ status: 'pending_review' })
    .populate('instructor', 'firstName lastName email')
    .sort({ createdAt: -1 })
    .limit(20);
  res.status(200).json(new ApiResponse(200, { courses }));
});

const getRecentUsers = asyncHandler(async (req, res) => {
  const users = await User.find().sort({ createdAt: -1 }).limit(20).select('firstName lastName email role isActive createdAt plan');
  res.status(200).json(new ApiResponse(200, { users }));
});

const approveCourse = asyncHandler(async (req, res) => {
  const course = await Course.findById(req.params.id);
  if (!course) throw new ApiError(404, 'Course not found.');
  course.status = 'published';
  await course.save();
  res.status(200).json(new ApiResponse(200, { course }, 'Course published.'));
});

const rejectCourse = asyncHandler(async (req, res) => {
  const course = await Course.findById(req.params.id);
  if (!course) throw new ApiError(404, 'Course not found.');
  course.status = 'rejected';
  course.rejectionReason = req.body.reason || 'Does not meet quality standards.';
  await course.save();
  res.status(200).json(new ApiResponse(200, { course }, 'Course rejected.'));
});

const suspendUser = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) throw new ApiError(404, 'User not found.');
  if (user.role === 'admin') throw new ApiError(403, 'Cannot suspend another admin.');
  user.isActive = !user.isActive;
  user.suspendedReason = user.isActive ? '' : (req.body.reason || 'Suspended by admin');
  await user.save();
  res.status(200).json(new ApiResponse(200, null, user.isActive ? 'User reactivated.' : 'User suspended.'));
});

const getAllUsers = asyncHandler(async (req, res) => {
  const { page = 1, limit = 20, search, role } = req.query;
  const filter = {};
  if (search) filter.$or = [{ firstName: new RegExp(escapeRegex(search), 'i') }, { email: new RegExp(escapeRegex(search), 'i') }];
  if (role) filter.role = role;
  const skip = (Number(page) - 1) * Number(limit);
  const [users, total] = await Promise.all([
    User.find(filter).select('-password').sort({ createdAt: -1 }).skip(skip).limit(Number(limit)),
    User.countDocuments(filter),
  ]);
  res.status(200).json(new ApiResponse(200, { users, pagination: { page: Number(page), total, totalPages: Math.ceil(total / Number(limit)) } }));
});

const getAllCourses = asyncHandler(async (req, res) => {
  const { page = 1, limit = 20, status } = req.query;
  const filter = status ? { status } : {};
  const skip = (Number(page) - 1) * Number(limit);
  const [courses, total] = await Promise.all([
    Course.find(filter).populate('instructor', 'firstName lastName').sort({ createdAt: -1 }).skip(skip).limit(Number(limit)),
    Course.countDocuments(filter),
  ]);
  res.status(200).json(new ApiResponse(200, { courses, pagination: { page: Number(page), total, totalPages: Math.ceil(total / Number(limit)) } }));
});

const getAllPayments = asyncHandler(async (req, res) => {
  const { page = 1, limit = 20, status } = req.query;
  const filter = status ? { status } : { status: { $ne: 'created' } }; // exclude never-completed checkout attempts by default
  const skip = (Number(page) - 1) * Number(limit);
  const [payments, total] = await Promise.all([
    Payment.find(filter)
      .populate('user', 'firstName lastName email')
      .populate('course', 'title')
      .sort({ createdAt: -1 })
      .skip(skip).limit(Number(limit)),
    Payment.countDocuments(filter),
  ]);
  res.status(200).json(new ApiResponse(200, { payments, pagination: { page: Number(page), total, totalPages: Math.ceil(total / Number(limit)) } }));
});

// ── POST /api/v1/admin/payments/:id/refund ────────────────────────────────────
/**
 * Refunds a payment (fully or partially) via Razorpay's official refund API,
 * and — only on a FULL refund — revokes the access that payment granted.
 *
 * Idempotency: multiple concurrent/duplicate requests for the same payment
 * cannot create multiple refunds. The `findOneAndUpdate` below atomically
 * transitions status from ('paid'|'partially_refunded') to
 * 'refund_processing' — this is a single atomic database operation, so if
 * two requests race, only the first can ever match that filter; the second
 * finds no matching document (status is already 'refund_processing') and is
 * rejected with a 409 before ever calling Razorpay. This mirrors the same
 * atomic-guard pattern used for the enrollment race-condition fix elsewhere
 * in this codebase, rather than a check-then-act read/write that could race.
 */
const refundPaymentHandler = async (req, res) => {
  const { amount, reason } = req.body;

  const existing = await Payment.findById(req.params.id);
  if (!existing) throw new ApiError(404, 'Payment not found.');
  if (!existing.razorpayPaymentId) {
    throw new ApiError(400, 'This payment was never completed and has nothing to refund.');
  }

  // Validates the requested amount and computes the exact refund amount —
  // throws ApiError for anything invalid (already fully refunded, amount
  // exceeds what's left, etc.) before we ever touch the database or Razorpay.
  const amountToRefund = computeRefundAmount(existing, amount);

  const locked = await Payment.findOneAndUpdate(
    { _id: existing._id, status: { $in: ['paid', 'partially_refunded'] } },
    { $set: { status: 'refund_processing' } },
    { new: true }
  );
  if (!locked) {
    throw new ApiError(409, 'This payment is already being refunded or is not in a refundable state.');
  }

  let razorpayRefund;
  try {
    const razorpay = getRazorpay();
    razorpayRefund = await razorpay.payments.refund(existing.razorpayPaymentId, {
      amount: amountToRefund,
      notes: { reason: reason || 'Admin-initiated refund', initiatedBy: req.user._id.toString() },
    });
  } catch (err) {
    // Roll back the lock so this is retryable — leaving it stuck in
    // 'refund_processing' would permanently block any future refund attempt.
    await Payment.updateOne({ _id: existing._id }, { $set: { status: locked.refundedAmount > 0 ? 'partially_refunded' : 'paid' } });
    logger.error(`Refund FAILED for payment ${existing._id} (razorpay payment ${existing.razorpayPaymentId}): ${err.message}`);
    throw new ApiError(502, `Refund failed: ${err.message}`);
  }

  const newStatus = computeNewPaymentStatus(existing, amountToRefund);
  const payment = await Payment.findByIdAndUpdate(
    existing._id,
    {
      $inc: { refundedAmount: amountToRefund },
      $set: { status: newStatus },
      $push: {
        refunds: {
          refundId: razorpayRefund.id,
          amount: amountToRefund,
          reason: reason || '',
          status: razorpayRefund.status,
          initiatedBy: req.user._id,
          createdAt: new Date(),
        },
      },
    },
    { new: true }
  );

  logger.info(
    `Refund SUCCEEDED: payment=${payment._id} razorpayRefund=${razorpayRefund.id} amount=${amountToRefund} ` +
    `newStatus=${newStatus} initiatedBy=${req.user._id} reason="${reason || ''}"`
  );

  // Revoke access only on a full refund — a partial refund is a price
  // adjustment, not a cancellation, so the student keeps what they paid for.
  if (newStatus === 'refunded') {
    if (payment.type === 'course') {
      const enrollment = await Enrollment.findOneAndDelete({ student: payment.user, course: payment.course });
      if (enrollment) {
        await Course.findByIdAndUpdate(payment.course, { $inc: { enrolledCount: -1 } });
        await Certificate.deleteMany({ student: payment.user, course: payment.course });
      }
    } else if (payment.type === 'subscription') {
      await Subscription.findOneAndUpdate(
        { user: payment.user },
        { status: 'cancelled', cancelledAt: new Date(), currentPeriodEnd: new Date(), cancelAtPeriodEnd: false }
      );
      await User.findByIdAndUpdate(payment.user, { plan: 'free', planExpiresAt: null });
    }
    logger.info(`Access revoked for user=${payment.user} after full refund of payment=${payment._id}`);
  }

  const refundedUser = await User.findById(payment.user).select('firstName email');
  if (refundedUser) {
    await sendEmailBestEffort({
      to: refundedUser.email,
      subject: 'Your SkillSphere refund has been processed',
      html: `<div style="font-family:sans-serif;max-width:480px;margin:0 auto">
        <h2 style="color:#6C47FF">Refund processed</h2>
        <p>Hi ${refundedUser.firstName}, a refund of ₹${(amountToRefund / 100).toFixed(2)} has been issued to your original payment method.</p>
        <p style="color:#888;font-size:12px">Refund reference: ${razorpayRefund.id}. It may take 5-7 business days to reflect, depending on your bank.</p>
      </div>`,
    });
  }

  res.status(200).json(new ApiResponse(200, { payment }, `Refund of ₹${(amountToRefund / 100).toFixed(2)} processed successfully.`));
};

const refundPayment = asyncHandler(refundPaymentHandler);

module.exports = {
  getStats, getPendingCourses, getRecentUsers, approveCourse, rejectCourse, suspendUser,
  getAllUsers, getAllCourses, getAllPayments, refundPayment,
  // exported only for unit testing the handler logic directly, without
  // needing to simulate Express's asyncHandler/next-callback plumbing
  _refundPayment: refundPaymentHandler,
};
