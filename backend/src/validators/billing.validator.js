const Joi = require('joi');

// ── Course checkout ───────────────────────────────────────────────────────────
const createCourseOrderSchema = Joi.object({
  courseId: Joi.string().hex().length(24).required(),
});

const verifyCoursePaymentSchema = Joi.object({
  razorpayOrderId: Joi.string().required(),
  razorpayPaymentId: Joi.string().required(),
  razorpaySignature: Joi.string().required(),
  courseId: Joi.string().hex().length(24).required(),
});

// ── Plan subscription ─────────────────────────────────────────────────────────
const createPlanOrderSchema = Joi.object({
  plan: Joi.string().valid('pro', 'premium').required(),
});

const verifyPlanPaymentSchema = Joi.object({
  razorpayOrderId: Joi.string().required(),
  razorpayPaymentId: Joi.string().required(),
  razorpaySignature: Joi.string().required(),
  plan: Joi.string().valid('pro', 'premium').required(),
});

module.exports = {
  createCourseOrderSchema,
  verifyCoursePaymentSchema,
  createPlanOrderSchema,
  verifyPlanPaymentSchema,
};
