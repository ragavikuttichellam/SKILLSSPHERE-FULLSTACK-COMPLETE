jest.mock('../../src/models/Payment');
jest.mock('../../src/models/Enrollment');
jest.mock('../../src/models/Course', () => ({ Course: { findByIdAndUpdate: jest.fn() } }));
jest.mock('../../src/models/Certificate');
jest.mock('../../src/models/Subscription');
jest.mock('../../src/models/User');
jest.mock('../../src/config/razorpay');
jest.mock('../../src/utils/sendEmail');

const Payment = require('../../src/models/Payment');
const Enrollment = require('../../src/models/Enrollment');
const { Course } = require('../../src/models/Course');
const Certificate = require('../../src/models/Certificate');
const { Subscription } = require('../../src/models/Subscription');
const { User } = require('../../src/models/User');
const { getRazorpay } = require('../../src/config/razorpay');
const { sendEmailBestEffort } = require('../../src/utils/sendEmail');
const { _refundPayment: refundPayment } = require('../../src/controllers/admin.controller');

function mockReqRes({ body = {}, params = {} } = {}) {
  const req = { body, params, user: { _id: 'admin1' } };
  const res = { statusCode: null, jsonBody: null, status(c) { this.statusCode = c; return this; }, json(b) { this.jsonBody = b; return this; } };
  return { req, res };
}

const basePayment = {
  _id: 'pay1',
  user: 'user1',
  course: 'course1',
  type: 'course',
  amount: 100000, // ₹1000.00
  refundedAmount: 0,
  razorpayPaymentId: 'pay_razorpay123',
  status: 'paid',
};

beforeEach(() => {
  jest.clearAllMocks();
  getRazorpay.mockReturnValue({
    payments: { refund: jest.fn().mockResolvedValue({ id: 'rfnd_abc123', status: 'processed' }) },
  });
  User.findById.mockReturnValue({ select: jest.fn().mockResolvedValue({ firstName: 'Test', email: 'test@example.com' }) });
  sendEmailBestEffort.mockResolvedValue();
});

describe('refundPayment — idempotency', () => {
  it('proceeds and calls Razorpay when the atomic lock succeeds', async () => {
    Payment.findById.mockResolvedValue({ ...basePayment });
    Payment.findOneAndUpdate.mockResolvedValue({ ...basePayment, status: 'refund_processing' });
    Payment.findByIdAndUpdate.mockResolvedValue({ ...basePayment, status: 'refunded', refundedAmount: 100000 });

    const { req, res } = mockReqRes({ params: { id: 'pay1' } });
    await refundPayment(req, res);

    expect(getRazorpay().payments.refund).toHaveBeenCalledWith('pay_razorpay123', expect.objectContaining({ amount: 100000 }));
    expect(res.statusCode).toBe(200);
  });

  it('rejects with 409 and NEVER calls Razorpay when the atomic lock fails (simulates a concurrent duplicate click)', async () => {
    Payment.findById.mockResolvedValue({ ...basePayment });
    // Simulates the exact race: another request already flipped status to
    // 'refund_processing' between this request's findById and its lock
    // attempt, so the filter { status: { $in: ['paid','partially_refunded'] } }
    // no longer matches — findOneAndUpdate returns null.
    Payment.findOneAndUpdate.mockResolvedValue(null);

    const { req, res } = mockReqRes({ params: { id: 'pay1' } });
    await expect(refundPayment(req, res)).rejects.toMatchObject({ statusCode: 409 });

    expect(getRazorpay().payments.refund).not.toHaveBeenCalled();
    expect(Payment.findByIdAndUpdate).not.toHaveBeenCalled();
  });

  it('rejects a refund attempt on an already-fully-refunded payment before ever taking the lock', async () => {
    Payment.findById.mockResolvedValue({ ...basePayment, status: 'refunded', refundedAmount: 100000 });

    const { req, res } = mockReqRes({ params: { id: 'pay1' } });
    await expect(refundPayment(req, res)).rejects.toMatchObject({ statusCode: 409 });

    expect(Payment.findOneAndUpdate).not.toHaveBeenCalled();
    expect(getRazorpay().payments.refund).not.toHaveBeenCalled();
  });

  it('rolls back the lock to a retryable status if the Razorpay call itself fails', async () => {
    Payment.findById.mockResolvedValue({ ...basePayment });
    Payment.findOneAndUpdate.mockResolvedValue({ ...basePayment, status: 'refund_processing', refundedAmount: 0 });
    getRazorpay.mockReturnValue({
      payments: { refund: jest.fn().mockRejectedValue(new Error('Razorpay gateway timeout')) },
    });
    Payment.updateOne.mockResolvedValue({});

    const { req, res } = mockReqRes({ params: { id: 'pay1' } });
    await expect(refundPayment(req, res)).rejects.toMatchObject({ statusCode: 502 });

    // Rolled back to 'paid' since refundedAmount was 0 before this attempt
    expect(Payment.updateOne).toHaveBeenCalledWith({ _id: 'pay1' }, { $set: { status: 'paid' } });
  });
});

describe('refundPayment — access revocation only on full refund', () => {
  it('revokes course enrollment and deletes certificates on a FULL refund', async () => {
    Payment.findById.mockResolvedValue({ ...basePayment });
    Payment.findOneAndUpdate.mockResolvedValue({ ...basePayment, status: 'refund_processing' });
    Payment.findByIdAndUpdate.mockResolvedValue({ ...basePayment, status: 'refunded', refundedAmount: 100000 });
    Enrollment.findOneAndDelete.mockResolvedValue({ _id: 'enroll1' }); // enrollment existed and was deleted

    const { req, res } = mockReqRes({ params: { id: 'pay1' } });
    await refundPayment(req, res);

    expect(Enrollment.findOneAndDelete).toHaveBeenCalledWith({ student: 'user1', course: 'course1' });
    expect(Course.findByIdAndUpdate).toHaveBeenCalledWith('course1', { $inc: { enrolledCount: -1 } });
    expect(Certificate.deleteMany).toHaveBeenCalledWith({ student: 'user1', course: 'course1' });
  });

  it('does NOT revoke access on a PARTIAL refund', async () => {
    Payment.findById.mockResolvedValue({ ...basePayment });
    Payment.findOneAndUpdate.mockResolvedValue({ ...basePayment, status: 'refund_processing' });
    Payment.findByIdAndUpdate.mockResolvedValue({ ...basePayment, status: 'partially_refunded', refundedAmount: 40000 });

    const { req, res } = mockReqRes({ body: { amount: 40000 }, params: { id: 'pay1' } });
    await refundPayment(req, res);

    expect(Enrollment.findOneAndDelete).not.toHaveBeenCalled();
    expect(Course.findByIdAndUpdate).not.toHaveBeenCalled();
    expect(Certificate.deleteMany).not.toHaveBeenCalled();
  });

  it('resets plan and cancels subscription on a FULL subscription refund', async () => {
    const subPayment = { ...basePayment, type: 'subscription', course: null, plan: 'pro' };
    Payment.findById.mockResolvedValue(subPayment);
    Payment.findOneAndUpdate.mockResolvedValue({ ...subPayment, status: 'refund_processing' });
    Payment.findByIdAndUpdate.mockResolvedValue({ ...subPayment, status: 'refunded', refundedAmount: 100000 });

    const { req, res } = mockReqRes({ params: { id: 'pay1' } });
    await refundPayment(req, res);

    expect(Subscription.findOneAndUpdate).toHaveBeenCalledWith(
      { user: 'user1' },
      expect.objectContaining({ status: 'cancelled' })
    );
    expect(User.findByIdAndUpdate).toHaveBeenCalledWith('user1', { plan: 'free', planExpiresAt: null });
  });
});

describe('refundPayment — validation', () => {
  it('rejects a refund for a payment that was never completed', async () => {
    Payment.findById.mockResolvedValue({ ...basePayment, razorpayPaymentId: null, status: 'created' });

    const { req, res } = mockReqRes({ params: { id: 'pay1' } });
    await expect(refundPayment(req, res)).rejects.toMatchObject({ statusCode: 400 });
    expect(Payment.findOneAndUpdate).not.toHaveBeenCalled();
  });

  it('rejects a refund for a nonexistent payment', async () => {
    Payment.findById.mockResolvedValue(null);
    const { req, res } = mockReqRes({ params: { id: 'doesnotexist' } });
    await expect(refundPayment(req, res)).rejects.toMatchObject({ statusCode: 404 });
  });
});
