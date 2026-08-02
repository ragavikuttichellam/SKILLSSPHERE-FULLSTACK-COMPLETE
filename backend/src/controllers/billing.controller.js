const crypto = require('crypto');
const { getRazorpay } = require('../config/razorpay');
const { Course } = require('../models/Course');
const Enrollment = require('../models/Enrollment');
const Payment = require('../models/Payment');
const { Subscription } = require('../models/Subscription');
const { User } = require('../models/User');
const ApiError = require('../utils/ApiError');
const ApiResponse = require('../utils/ApiResponse');
const asyncHandler = require('../utils/asyncHandler');
const { env } = require('../config/env');
const { sendEmailBestEffort, paymentReceiptEmailTemplate } = require('../utils/sendEmail');

// Plan prices in paise (INR). 1 INR = 100 paise.
const PLAN_PRICES = {
  pro: 49900,       // ₹499/month
  premium: 99900,   // ₹999/month
};

// Plan expiry: 30 days from activation
const PLAN_DURATION_MS = 30 * 24 * 60 * 60 * 1000;

/**
 * Verifies the Razorpay payment signature using HMAC-SHA256.
 * This is the critical step that prevents a bad actor from calling
 * the verify endpoint with fabricated ids to unlock paid content
 * without actually paying — the signature is unforgeable without the
 * KEY_SECRET which only the server holds.
 */
function verifySignature(orderId, paymentId, signature) {
  if (typeof signature !== 'string' || !signature) return false;
  const body = `${orderId}|${paymentId}`;
  const expectedSignature = crypto
    .createHmac('sha256', env.razorpay.keySecret)
    .update(body)
    .digest('hex');
  const expectedBuf = Buffer.from(expectedSignature, 'hex');
  const actualBuf = Buffer.from(signature, 'hex');
  // Buffers must be equal length for timingSafeEqual, and mismatched length
  // already means an invalid signature — checking length first is not a
  // meaningful timing leak (the attacker learns nothing beyond "wrong length",
  // which they could trivially know already).
  if (expectedBuf.length !== actualBuf.length) return false;
  return crypto.timingSafeEqual(expectedBuf, actualBuf);
}

// ── POST /api/v1/billing/course/order ─────────────────────────────────────────
/**
 * Step 1 of the course-purchase flow.
 * Creates a Razorpay order (just a server-side reservation with an amount and
 * currency). The frontend uses the returned orderId to open the Razorpay
 * checkout modal and collect card/UPI details — the server never touches
 * payment instrument data (PCI-DSS compliance).
 */
const createCourseOrder = asyncHandler(async (req, res) => {
  const { courseId } = req.body;

  const course = await Course.findById(courseId);
  if (!course || course.status !== 'published') {
    throw new ApiError(404, 'Course not found or not available.');
  }

  const alreadyEnrolled = await Enrollment.findOne({ student: req.user._id, course: course._id });
  if (alreadyEnrolled) {
    throw new ApiError(409, 'You are already enrolled in this course.');
  }

  const effectivePrice = course.effectivePrice();
  if (effectivePrice === 0) {
    throw new ApiError(400, 'This is a free course. Use the enroll endpoint instead.');
  }

  // Amount in paise
  const amountPaise = Math.round(effectivePrice * 100);

  const razorpay = getRazorpay();
  const order = await razorpay.orders.create({
    amount: amountPaise,
    currency: 'INR',
    receipt: `course_${courseId}_${req.user._id}`,
    notes: {
      courseId: courseId.toString(),
      userId: req.user._id.toString(),
      courseTitle: course.title,
    },
  });

  // Persist a Payment record in 'created' state so we can reconcile even if
  // the user closes the browser before completing payment.
  await Payment.create({
    user: req.user._id,
    course: course._id,
    type: 'course',
    amount: amountPaise,
    razorpayOrderId: order.id,
    status: 'created',
  });

  res.status(201).json(
    new ApiResponse(201, {
      orderId: order.id,
      amount: order.amount,
      currency: order.currency,
      keyId: env.razorpay.keyId,        // sent to frontend to initialise the Razorpay checkout widget
      courseName: course.title,
    })
  );
});

// ── POST /api/v1/billing/course/verify ────────────────────────────────────────
/**
 * Step 2 of the course-purchase flow — called by the frontend AFTER the
 * Razorpay modal fires its success callback.
 *
 * The signature check is the only proof-of-payment. Only after it passes do
 * we: mark the Payment as paid, create the Enrollment, and update the course's
 * enrolledCount.
 */
const verifyCoursePayment = asyncHandler(async (req, res) => {
  const { razorpayOrderId, razorpayPaymentId, razorpaySignature, courseId } = req.body;

  if (!verifySignature(razorpayOrderId, razorpayPaymentId, razorpaySignature)) {
    throw new ApiError(400, 'Payment verification failed — invalid signature.');
  }

  const payment = await Payment.findOne({
    razorpayOrderId,
    user: req.user._id,
    status: 'created',
  });
  if (!payment) {
    throw new ApiError(404, 'Payment record not found or already processed.');
  }

  // Idempotent enrollment check — if a retry hits this endpoint a second time
  // the enrollment might already exist, which is fine.
  const existingEnrollment = await Enrollment.findOne({ student: req.user._id, course: courseId });
  if (!existingEnrollment) {
    await Enrollment.create({
      student: req.user._id,
      course: courseId,
      source: 'paid',
    });
    await Course.findByIdAndUpdate(courseId, { $inc: { enrolledCount: 1 } });
  }

  payment.razorpayPaymentId = razorpayPaymentId;
  payment.razorpaySignature = razorpaySignature;
  payment.status = 'paid';
  payment.paidAt = new Date();
  await payment.save();

  // Best-effort receipt email — a delivery failure here must not affect the
  // response, since the payment itself was already successfully verified
  // and the enrollment already granted above.
  const purchasedCourse = await Course.findById(courseId).select('title');
  await sendEmailBestEffort({
    to: req.user.email,
    subject: 'Your SkillSphere payment receipt',
    html: paymentReceiptEmailTemplate(req.user.firstName, {
      itemName: purchasedCourse?.title || 'Course purchase',
      amountPaise: payment.amount,
      currency: payment.currency,
      paymentId: payment.razorpayPaymentId,
      paidAt: payment.paidAt,
      type: 'course',
    }),
  });

  res.status(200).json(new ApiResponse(200, { courseId }, 'Payment verified. You are now enrolled!'));
});

// ── POST /api/v1/billing/plan/order ───────────────────────────────────────────
/**
 * Creates a Razorpay order for a Pro or Premium plan subscription.
 * One-time payment per billing period (not a Razorpay Subscription object —
 * that requires an account approval process; this simpler model works for MVP).
 */
const createPlanOrder = asyncHandler(async (req, res) => {
  const { plan } = req.body;
  const amountPaise = PLAN_PRICES[plan];

  const razorpay = getRazorpay();
  const order = await razorpay.orders.create({
    amount: amountPaise,
    currency: 'INR',
    receipt: `plan_${plan}_${req.user._id}`,
    notes: { userId: req.user._id.toString(), plan },
  });

  await Payment.create({
    user: req.user._id,
    plan,
    type: 'subscription',
    amount: amountPaise,
    razorpayOrderId: order.id,
    status: 'created',
  });

  res.status(201).json(
    new ApiResponse(201, {
      orderId: order.id,
      amount: order.amount,
      currency: order.currency,
      keyId: env.razorpay.keyId,
      plan,
    })
  );
});

// ── POST /api/v1/billing/plan/verify ──────────────────────────────────────────
const verifyPlanPayment = asyncHandler(async (req, res) => {
  const { razorpayOrderId, razorpayPaymentId, razorpaySignature, plan } = req.body;

  if (!verifySignature(razorpayOrderId, razorpayPaymentId, razorpaySignature)) {
    throw new ApiError(400, 'Payment verification failed — invalid signature.');
  }

  const payment = await Payment.findOne({
    razorpayOrderId,
    user: req.user._id,
    status: 'created',
  });
  if (!payment) {
    throw new ApiError(404, 'Payment record not found or already processed.');
  }

  payment.razorpayPaymentId = razorpayPaymentId;
  payment.razorpaySignature = razorpaySignature;
  payment.status = 'paid';
  payment.paidAt = new Date();
  await payment.save();

  // Upsert Subscription — if the user re-subscribes, this refreshes the period.
  const now = new Date();
  const periodEnd = new Date(now.getTime() + PLAN_DURATION_MS);

  await Subscription.findOneAndUpdate(
    { user: req.user._id },
    {
      user: req.user._id,
      plan,
      status: 'active',
      currentPeriodStart: now,
      currentPeriodEnd: periodEnd,
      cancelledAt: null,
      cancelAtPeriodEnd: false,
    },
    { upsert: true, new: true }
  );

  // Sync the denormalized plan field on User so auth tokens and /me responses
  // immediately reflect the new plan without a separate subscription lookup.
  await User.findByIdAndUpdate(req.user._id, {
    plan,
    planExpiresAt: periodEnd,
  });

  // Best-effort receipt email — see comment above verifyCoursePayment for why
  // this doesn't block the response.
  await sendEmailBestEffort({
    to: req.user.email,
    subject: 'Your SkillSphere payment receipt',
    html: paymentReceiptEmailTemplate(req.user.firstName, {
      itemName: `${plan.charAt(0).toUpperCase()}${plan.slice(1)} Plan (monthly)`,
      amountPaise: payment.amount,
      currency: payment.currency,
      paymentId: payment.razorpayPaymentId,
      paidAt: payment.paidAt,
      type: 'subscription',
    }),
  });

  res.status(200).json(
    new ApiResponse(200, { plan, expiresAt: periodEnd }, `${plan} plan activated!`)
  );
});

// ── GET /api/v1/billing/subscription ─────────────────────────────────────────
const getMySubscription = asyncHandler(async (req, res) => {
  const sub = await Subscription.findOne({ user: req.user._id });
  res.status(200).json(new ApiResponse(200, { subscription: sub || null }));
});

// ── POST /api/v1/billing/subscription/cancel ────────────────────────────────
const cancelSubscription = asyncHandler(async (req, res) => {
  const sub = await Subscription.findOne({ user: req.user._id });
  if (!sub || sub.status !== 'active') {
    throw new ApiError(404, 'No active subscription found.');
  }
  sub.cancelAtPeriodEnd = true;
  sub.cancelledAt = new Date();
  await sub.save();

  res.status(200).json(
    new ApiResponse(200, null, `Subscription cancelled. You'll retain ${sub.plan} access until ${sub.currentPeriodEnd?.toDateString()}.`)
  );
});

// ── GET /api/v1/billing/invoices ──────────────────────────────────────────────
const getMyInvoices = asyncHandler(async (req, res) => {
  const payments = await Payment.find({
    user: req.user._id,
    status: { $in: ['paid', 'refunded', 'partially_refunded'] },
  })
    .populate('course', 'title slug')
    .sort({ paidAt: -1 })
    .limit(50);

  res.status(200).json(new ApiResponse(200, { payments }));
});

// ── POST /api/v1/billing/webhook (Razorpay → server) ─────────────────────────
/**
 * Razorpay sends signed POST events (payment.captured, payment.failed, etc.)
 * to this endpoint. We verify using the webhook secret — different from the
 * key secret, set in your Razorpay dashboard under Webhooks.
 * This provides a fallback: if the user closes the browser before the
 * /verify endpoint fires, the webhook still marks the payment complete
 * and activates the enrollment/subscription.
 */
const handleWebhook = asyncHandler(async (req, res) => {
  const signature = req.headers['x-razorpay-signature'];
  const body = req.rawBody; // populated by the raw-body middleware in app.js

  if (!env.razorpay.webhookSecret) {
    // Webhook secret not configured — accept but do nothing in dev
    return res.status(200).json({ received: true });
  }

  const expectedSig = crypto
    .createHmac('sha256', env.razorpay.webhookSecret)
    .update(body)
    .digest('hex');

  const expectedBuf = Buffer.from(expectedSig, 'hex');
  const actualBuf = Buffer.from(typeof signature === 'string' ? signature : '', 'hex');
  const validSignature =
    expectedBuf.length === actualBuf.length && crypto.timingSafeEqual(expectedBuf, actualBuf);

  if (!validSignature) {
    throw new ApiError(400, 'Invalid webhook signature.');
  }

  const event = JSON.parse(body);

  if (event.event === 'payment.captured') {
    const { order_id: orderId, id: paymentId } = event.payload.payment.entity;

    const payment = await Payment.findOne({ razorpayOrderId: orderId, status: 'created' });
    if (payment) {
      payment.razorpayPaymentId = paymentId;
      payment.status = 'paid';
      payment.paidAt = new Date();
      await payment.save();

      if (payment.type === 'course' && payment.course) {
        const exists = await Enrollment.findOne({ student: payment.user, course: payment.course });
        if (!exists) {
          await Enrollment.create({ student: payment.user, course: payment.course, source: 'paid' });
          await Course.findByIdAndUpdate(payment.course, { $inc: { enrolledCount: 1 } });
        }
      }

      if (payment.type === 'subscription' && payment.plan) {
        const now = new Date();
        const periodEnd = new Date(now.getTime() + PLAN_DURATION_MS);
        await Subscription.findOneAndUpdate(
          { user: payment.user },
          { user: payment.user, plan: payment.plan, status: 'active', currentPeriodStart: now, currentPeriodEnd: periodEnd },
          { upsert: true }
        );
        await User.findByIdAndUpdate(payment.user, { plan: payment.plan, planExpiresAt: periodEnd });
      }
    }
  }

  if (event.event === 'payment.failed') {
    const { order_id: orderId } = event.payload.payment.entity;
    await Payment.findOneAndUpdate(
      { razorpayOrderId: orderId, status: 'created' },
      { status: 'failed', failureReason: event.payload.payment.entity.error_description || 'Payment failed' }
    );
  }

  res.status(200).json({ received: true });
});

module.exports = {
  createCourseOrder,
  verifyCoursePayment,
  createPlanOrder,
  verifyPlanPayment,
  getMySubscription,
  cancelSubscription,
  getMyInvoices,
  handleWebhook,
  // exported only for unit testing the signature-verification logic in isolation
  _verifySignature: verifySignature,
};
