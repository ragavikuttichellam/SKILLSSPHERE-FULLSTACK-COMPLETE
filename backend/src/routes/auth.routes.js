const express = require('express');
const authController = require('../controllers/auth.controller');
const { verifyJWT, requireEmailVerified } = require('../middleware/auth.middleware');
const { authLimiter } = require('../middleware/rateLimit.middleware');
const validate = require('../middleware/validate.middleware');
const {
  registerSchema,
  loginSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
  changePasswordSchema,
  updateProfileSchema,
  resendVerificationSchema,
  deleteAccountSchema,
} = require('../validators/auth.validator');

const router = express.Router();

// ── Public routes ────────────────────────────────────────────────────────────
router.post('/register', authLimiter, validate(registerSchema), authController.register);
router.post('/login', authLimiter, validate(loginSchema), authController.login);
router.post('/refresh', authController.refresh);
router.get('/verify-email/:token', authController.verifyEmail);
router.post('/resend-verification', validate(resendVerificationSchema), authController.resendVerificationEmail);
router.post(
  '/forgot-password',
  authLimiter,
  validate(forgotPasswordSchema),
  authController.forgotPassword
);
router.post('/reset-password', authLimiter, validate(resetPasswordSchema), authController.resetPassword);

// ── Google OAuth (not implemented) ───────────────────────────────────────────
router.get('/google', (req, res) => {
  res.status(501).json({
    success: false,
    message:
      'Google OAuth is intentionally not implemented in this deployment. If you need social login, configure Google Identity Services or Passport and set GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, and GOOGLE_CALLBACK_URL.',
  });
});

// ── Protected routes (require valid access token) ────────────────────────────
router.use(verifyJWT);
router.post('/logout', authController.logout);
router.post('/logout-all', authController.logoutAll);
router.patch('/change-password', validate(changePasswordSchema), authController.changePassword);
// Deliberately above requireEmailVerified — an unverified user must still be
// able to delete their own account.
router.delete('/me', validate(deleteAccountSchema), authController.deleteMe);

// ── Fully verified-user routes ─────────────────────────────────────────────
router.use(requireEmailVerified);
router.get('/me', authController.getMe);
router.patch('/me', validate(updateProfileSchema), authController.updateMe);

module.exports = router;
