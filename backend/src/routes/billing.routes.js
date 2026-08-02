const express = require('express');
const billingController = require('../controllers/billing.controller');
const { verifyJWT, requireEmailVerified } = require('../middleware/auth.middleware');
const validate = require('../middleware/validate.middleware');
const {
  createCourseOrderSchema,
  verifyCoursePaymentSchema,
  createPlanOrderSchema,
  verifyPlanPaymentSchema,
} = require('../validators/billing.validator');

const router = express.Router();

// ── Razorpay webhook — must be BEFORE verifyJWT and body-parsing middleware,
//    because Razorpay sends a raw body that needs to be verified as-is.
//    The raw body is captured via the `rawBody` middleware in app.js
//    (applied only to this route). No auth required — Razorpay calls this.
router.post('/webhook', billingController.handleWebhook);

// ── All routes below require authentication ───────────────────────────────────
router.use(verifyJWT, requireEmailVerified);

// Course purchase flow
router.post('/course/order', validate(createCourseOrderSchema), billingController.createCourseOrder);
router.post('/course/verify', validate(verifyCoursePaymentSchema), billingController.verifyCoursePayment);

// Plan subscription flow
router.post('/plan/order', validate(createPlanOrderSchema), billingController.createPlanOrder);
router.post('/plan/verify', validate(verifyPlanPaymentSchema), billingController.verifyPlanPayment);

// Subscription management
router.get('/subscription', billingController.getMySubscription);
router.post('/subscription/cancel', billingController.cancelSubscription);

// Invoice / payment history
router.get('/invoices', billingController.getMyInvoices);

module.exports = router;
