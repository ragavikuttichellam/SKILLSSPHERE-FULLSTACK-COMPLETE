const mongoose = require('mongoose');
const { Schema } = mongoose;

const PLANS = ['free', 'pro', 'premium'];

const subscriptionSchema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true, unique: true, index: true },

    plan: { type: String, enum: PLANS, required: true, default: 'free' },

    // Razorpay IDs — null for free-tier or manually activated accounts
    razorpaySubscriptionId: { type: String, default: null, sparse: true },
    razorpayCustomerId: { type: String, default: null },

    status: {
      type: String,
      enum: ['active', 'cancelled', 'expired', 'paused'],
      default: 'active',
    },

    currentPeriodStart: { type: Date, default: null },
    currentPeriodEnd: { type: Date, default: null },   // null = lifetime / free tier

    cancelledAt: { type: Date, default: null },
    cancelAtPeriodEnd: { type: Boolean, default: false },
  },
  { timestamps: true }
);

subscriptionSchema.methods.isActive = function () {
  if (this.status !== 'active') return false;
  if (!this.currentPeriodEnd) return true;        // free tier has no expiry
  return this.currentPeriodEnd > new Date();
};

const Subscription = mongoose.model('Subscription', subscriptionSchema);
module.exports = { Subscription, PLANS };
