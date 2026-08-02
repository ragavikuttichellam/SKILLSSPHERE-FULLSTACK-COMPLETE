const mongoose = require('mongoose');
const { Schema } = mongoose;

const paymentSchema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },

    // What was purchased — exactly one of these is set
    course: { type: Schema.Types.ObjectId, ref: 'Course', default: null },
    plan: { type: String, enum: ['pro', 'premium'], default: null },

    type: { type: String, enum: ['course', 'subscription'], required: true },

    amount: { type: Number, required: true },   // in paise (INR smallest unit, same as Razorpay)
    currency: { type: String, default: 'INR' },

    // Razorpay identifiers
    razorpayOrderId: { type: String, required: true, index: true },
    razorpayPaymentId: { type: String, default: null, index: true, sparse: true },
    razorpaySignature: { type: String, default: null, select: false }, // stored but not exposed

    status: {
      type: String,
      // 'refund_processing' is a short-lived transient state used purely as
      // an atomic idempotency lock while a refund call to Razorpay is in
      // flight — see refundPayment in admin.controller.js. It's rolled back
      // to the prior status if the Razorpay call fails, or advanced to
      // 'refunded'/'partially_refunded' on success.
      enum: ['created', 'paid', 'failed', 'refunded', 'partially_refunded', 'refund_processing'],
      default: 'created',
      index: true,
    },

    paidAt: { type: Date, default: null },
    failureReason: { type: String, default: '' },

    // Cumulative amount refunded so far, in paise. Never exceeds `amount`.
    refundedAmount: { type: Number, default: 0 },

    // Complete refund history — the original payment record is never
    // mutated away or deleted on refund, and every refund attempt (partial
    // or full) is appended here rather than overwriting prior entries.
    refunds: [
      {
        refundId: { type: String, required: true }, // Razorpay refund id (rfnd_xxx)
        amount: { type: Number, required: true },    // paise
        reason: { type: String, default: '' },
        status: { type: String, default: '' },       // Razorpay refund status at time of creation
        initiatedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
        createdAt: { type: Date, default: Date.now },
      },
    ],
  },
  { timestamps: true }
);

const Payment = mongoose.model('Payment', paymentSchema);
module.exports = Payment;
