const crypto = require('crypto');
const { User } = require('../models/User');
const RefreshToken = require('../models/RefreshToken');
const Notification = require('../models/Notification');
const Resume = require('../models/Resume');
const { Subscription } = require('../models/Subscription');
const ApiError = require('../utils/ApiError');
const ApiResponse = require('../utils/ApiResponse');
const asyncHandler = require('../utils/asyncHandler');
const {
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
  expiryToMs,
} = require('../utils/tokens');
const { sendEmailBestEffort, verificationEmailTemplate, resetPasswordEmailTemplate } = require('../utils/sendEmail');
const { deleteFromCloudinary } = require('../config/cloudinary');
const logger = require('../utils/logger');
const { env } = require('../config/env');

// ── Cookie helpers ──────────────────────────────────────────────────────────
// Cross-domain deploys (frontend on Vercel, backend on Render/Railway) need
// SameSite=None so the browser still sends these cookies on cross-site XHR
// requests. SameSite=None requires Secure, which is only true in production
// (env.cookieSecure) — locally (http://localhost) we stay on 'lax'.
const crossSiteCookie = env.cookieSecure ? 'none' : 'lax';

const accessCookieOptions = {
  httpOnly: true,
  secure: env.cookieSecure,
  sameSite: crossSiteCookie,
  maxAge: expiryToMs(env.jwt.accessExpiry),
};

const refreshCookieOptions = {
  httpOnly: true,
  secure: env.cookieSecure,
  sameSite: crossSiteCookie,
  maxAge: expiryToMs(env.jwt.refreshExpiry),
  path: '/api/v1/auth', // refresh cookie is only ever sent to auth routes
};

/**
 * Issues a fresh access+refresh token pair, persists the refresh token
 * (hashed) for revocation/rotation, and sets both as httpOnly cookies.
 * Also returns the raw tokens in case the client wants to store the
 * access token in memory instead (mobile apps, etc).
 */
async function issueTokens(res, user, req) {
  const accessToken = signAccessToken(user);
  const refreshToken = signRefreshToken(user);

  await RefreshToken.create({
    user: user._id,
    tokenHash: RefreshToken.hash(refreshToken),
    userAgent: req.headers['user-agent'] || '',
    ip: req.ip,
    expiresAt: new Date(Date.now() + expiryToMs(env.jwt.refreshExpiry)),
  });

  res.cookie('accessToken', accessToken, accessCookieOptions);
  res.cookie('refreshToken', refreshToken, refreshCookieOptions);

  return { accessToken, refreshToken };
}

// ── POST /api/v1/auth/register ──────────────────────────────────────────────
const register = asyncHandler(async (req, res) => {
  const { firstName, lastName, email, password, role } = req.body;

  const normalizedEmail = email?.trim().toLowerCase();

  const existing = await User.findOne({ email: normalizedEmail });
  if (existing) {
    // If the account was created via an external provider, instruct user to use that provider.
    if (existing.authProvider && existing.authProvider !== 'local') {
      throw new ApiError(400, 'An account with this email exists via your identity provider. Please sign in with that provider.');
    }

    // If the account exists but email is not verified, resend verification instead
    // of returning a hard conflict – this helps users who try to re-register.
    if (!existing.isEmailVerified) {
      const rawToken = existing.createEmailVerificationToken();
      await existing.save({ validateBeforeSave: false });

      const verifyUrl = `${env.clientUrl}/verify-email?token=${rawToken}`;
      await sendEmailBestEffort({
        to: existing.email,
        subject: 'Verify your SkillSphere account',
        html: verificationEmailTemplate(existing.firstName, verifyUrl),
      });

      return res.status(200).json(
        new ApiResponse(200, null, 'An account with this email already exists but is not verified. A verification link has been sent.')
      );
    }

    throw new ApiError(409, 'An account with this email already exists. Try logging in instead.');
  }

  const user = await User.create({
    firstName,
    lastName,
    email: normalizedEmail,
    password,
    role: role === 'instructor' ? 'instructor' : 'student',
    ...(role === 'instructor' && { instructorProfile: { appliedAt: new Date() } }),
  });

  const rawToken = user.createEmailVerificationToken();
  await user.save({ validateBeforeSave: false });

  const verifyUrl = `${env.clientUrl}/verify-email?token=${rawToken}`;
  await sendEmailBestEffort({
    to: user.email,
    subject: 'Verify your SkillSphere account',
    html: verificationEmailTemplate(user.firstName, verifyUrl),
  });

  res
    .status(201)
    .json(
      new ApiResponse(
        201,
        { user: user.toSafeJSON(), verificationSent: true },
        'Account created! Please check your email to verify your account.'
      )
    );
});

// ── POST /api/v1/auth/login ──────────────────────────────────────────────────
const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  const normalizedEmail = email?.trim().toLowerCase();

  const user = await User.findOne({ email: normalizedEmail }).select('+password');
  if (!user || !(await user.comparePassword(password))) {
    throw new ApiError(401, 'Incorrect email or password.');
  }

  if (!user.isActive) {
    throw new ApiError(403, 'Your account has been suspended. Contact support for details.');
  }

  if (!user.isEmailVerified) {
    throw new ApiError(403, 'Email not verified. Please verify your email before logging in.');
  }

  user.lastLoginAt = new Date();
  user.lastLoginIp = req.ip;
  await user.save({ validateBeforeSave: false });

  const { accessToken } = await issueTokens(res, user, req);

  res
    .status(200)
    .json(new ApiResponse(200, { user: user.toSafeJSON(), accessToken }, 'Logged in successfully.'));
});

// ── POST /api/v1/auth/refresh ────────────────────────────────────────────────
/**
 * Implements refresh token rotation: the incoming refresh token is verified
 * AND checked against the stored hash. If valid, it's revoked and a new
 * pair is issued. If the token isn't found in the DB (already used/revoked),
 * that's a signal of potential token theft — every session for that user
 * is revoked as a precaution.
 */
const refresh = asyncHandler(async (req, res) => {
  const token = req.cookies?.refreshToken || req.body?.refreshToken;
  if (!token) {
    throw new ApiError(401, 'No refresh token provided. Please log in again.');
  }

  let decoded;
  try {
    decoded = verifyRefreshToken(token);
  } catch {
    throw new ApiError(401, 'Refresh token is invalid or expired. Please log in again.');
  }

  const tokenHash = RefreshToken.hash(token);
  const stored = await RefreshToken.findOne({ tokenHash, user: decoded.sub });

  if (!stored || stored.revokedAt) {
    // Token reuse detected — nuke all sessions for this user as a precaution.
    await RefreshToken.updateMany(
      { user: decoded.sub, revokedAt: null },
      { revokedAt: new Date() }
    );
    throw new ApiError(401, 'This session is no longer valid. Please log in again.');
  }

  const user = await User.findById(decoded.sub);
  if (!user || !user.isActive) {
    throw new ApiError(401, 'Account no longer available.');
  }

  // Rotate: revoke the used token, issue a brand new pair.
  stored.revokedAt = new Date();
  const { accessToken, refreshToken: newRefreshToken } = await issueTokens(res, user, req);
  stored.replacedByTokenHash = RefreshToken.hash(newRefreshToken);
  await stored.save();

  res.status(200).json(new ApiResponse(200, { accessToken }, 'Token refreshed.'));
});

// ── POST /api/v1/auth/logout ──────────────────────────────────────────────────
const logout = asyncHandler(async (req, res) => {
  const token = req.cookies?.refreshToken;
  if (token) {
    await RefreshToken.updateOne(
      { tokenHash: RefreshToken.hash(token) },
      { revokedAt: new Date() }
    );
  }
  res.clearCookie('accessToken', { httpOnly: true, secure: env.cookieSecure, sameSite: crossSiteCookie });
  res.clearCookie('refreshToken', { httpOnly: true, secure: env.cookieSecure, sameSite: crossSiteCookie, path: '/api/v1/auth' });
  res.status(200).json(new ApiResponse(200, null, 'Logged out successfully.'));
});

// ── POST /api/v1/auth/logout-all ─────────────────────────────────────────────
/** Revokes every active session for the current user — e.g. "log out of all devices". */
const logoutAll = asyncHandler(async (req, res) => {
  await RefreshToken.updateMany(
    { user: req.user._id, revokedAt: null },
    { revokedAt: new Date() }
  );
  res.clearCookie('accessToken', { httpOnly: true, secure: env.cookieSecure, sameSite: crossSiteCookie });
  res.clearCookie('refreshToken', { httpOnly: true, secure: env.cookieSecure, sameSite: crossSiteCookie, path: '/api/v1/auth' });
  res.status(200).json(new ApiResponse(200, null, 'Logged out of all devices.'));
});

// ── GET /api/v1/auth/me ──────────────────────────────────────────────────────
const getMe = asyncHandler(async (req, res) => {
  res.status(200).json(new ApiResponse(200, { user: req.user.toSafeJSON() }));
});

// ── PATCH /api/v1/auth/me ─────────────────────────────────────────────────────
const updateMe = asyncHandler(async (req, res) => {
  const allowedFields = ['firstName', 'lastName', 'bio', 'headline', 'location', 'skills', 'socialLinks'];
  allowedFields.forEach((field) => {
    if (req.body[field] !== undefined) req.user[field] = req.body[field];
  });
  await req.user.save();
  res.status(200).json(new ApiResponse(200, { user: req.user.toSafeJSON() }, 'Profile updated.'));
});

// ── GET /api/v1/auth/verify-email/:token ─────────────────────────────────────
const verifyEmail = asyncHandler(async (req, res) => {
  const { token } = req.params;
  const hashedToken = crypto.createHash('sha256').update(token).digest('hex');

  const user = await User.findOne({
    emailVerificationToken: hashedToken,
    emailVerificationExpires: { $gt: Date.now() },
  }).select('+emailVerificationToken +emailVerificationExpires +passwordChangedAt');

  if (!user) {
    throw new ApiError(400, 'Verification link is invalid or has expired.');
  }

  user.isEmailVerified = true;
  user.emailVerificationToken = undefined;
  user.emailVerificationExpires = undefined;
  await user.save({ validateBeforeSave: false });

  await issueTokens(res, user, req);

  res.status(200).json(new ApiResponse(200, { user: user.toSafeJSON() }, 'Email verified successfully!'));
});

const resendVerificationEmail = asyncHandler(async (req, res) => {
  const email = req.body.email?.trim().toLowerCase();

  if (!email) {
    throw new ApiError(400, 'Email is required to resend verification.');
  }

  const user = await User.findOne({ email });
  if (!user) {
    // Do not leak whether the email is registered.
    return res.status(200).json(new ApiResponse(200, null, 'If an account exists for this email, a verification link has been sent.'));
  }

  if (user.authProvider !== 'local') {
    throw new ApiError(400, 'Email verification is handled by your identity provider.');
  }

  if (user.isEmailVerified) {
    throw new ApiError(400, 'Your email is already verified.');
  }

  const rawToken = user.createEmailVerificationToken();
  await user.save({ validateBeforeSave: false });

  const verifyUrl = `${env.clientUrl}/verify-email?token=${rawToken}`;
  await sendEmailBestEffort({
    to: user.email,
    subject: 'Verify your SkillSphere account',
    html: verificationEmailTemplate(user.firstName, verifyUrl),
  });

  res.status(200).json(new ApiResponse(200, null, 'If an account exists for this email, a verification link has been sent.'));
});

// ── POST /api/v1/auth/forgot-password ────────────────────────────────────────
const forgotPassword = asyncHandler(async (req, res) => {
  const { email } = req.body;
  const normalizedEmail = email?.trim().toLowerCase();
  const user = await User.findOne({ email: normalizedEmail });

  // Always return 200 regardless of whether the user exists — prevents
  // attackers from using this endpoint to enumerate registered emails.
  if (user && user.authProvider === 'local') {
    const rawToken = user.createPasswordResetToken();
    await user.save({ validateBeforeSave: false });

    const resetUrl = `${env.clientUrl}/reset-password?token=${rawToken}`;
    await sendEmailBestEffort({
      to: user.email,
      subject: 'Reset your SkillSphere password',
      html: resetPasswordEmailTemplate(user.firstName, resetUrl),
    });
  }

  res
    .status(200)
    .json(new ApiResponse(200, null, 'If an account exists for this email, a reset link has been sent.'));
});

// ── POST /api/v1/auth/reset-password ──────────────────────────────────────────
const resetPassword = asyncHandler(async (req, res) => {
  const { token, password } = req.body;
  const hashedToken = crypto.createHash('sha256').update(token).digest('hex');

  const user = await User.findOne({
    passwordResetToken: hashedToken,
    passwordResetExpires: { $gt: Date.now() },
  }).select('+passwordResetToken +passwordResetExpires');

  if (!user) {
    throw new ApiError(400, 'Reset link is invalid or has expired. Please request a new one.');
  }

  user.password = password;
  user.passwordResetToken = undefined;
  user.passwordResetExpires = undefined;
  await user.save();

  // Invalidate every existing session — a password reset should force re-login everywhere.
  await RefreshToken.updateMany({ user: user._id, revokedAt: null }, { revokedAt: new Date() });

  res.status(200).json(new ApiResponse(200, null, 'Password reset successfully. Please log in.'));
});

// ── PATCH /api/v1/auth/change-password ────────────────────────────────────────
const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;

  const user = await User.findById(req.user._id).select('+password');
  if (!(await user.comparePassword(currentPassword))) {
    throw new ApiError(401, 'Current password is incorrect.');
  }

  user.password = newPassword;
  await user.save();

  await RefreshToken.updateMany({ user: user._id, revokedAt: null }, { revokedAt: new Date() });

  res.status(200).json(new ApiResponse(200, null, 'Password changed. Please log in again.'));
});

// ── DELETE /api/v1/auth/me ────────────────────────────────────────────────────
/**
 * Self-service account deletion (GDPR-style "right to erasure").
 *
 * This is an ANONYMIZE, not a hard delete of the User document. Hard-deleting
 * would orphan every foreign key that points at this user — Enrollment,
 * Certificate, Payment, and (if they're an instructor) Course.instructor —
 * silently breaking other students' course access, certificate verification,
 * and financial/audit records. Instead we strip all personally-identifying
 * fields from the User doc in place (same _id, so every reference still
 * resolves) and hard-delete only the collections that are exclusively this
 * user's private data with no other party depending on them.
 */
const deleteMeHandler = async (req, res) => {
  const { password } = req.body;

  const user = await User.findById(req.user._id).select('+password');
  if (!user) {
    throw new ApiError(404, 'User not found.');
  }

  // Local accounts must confirm with their password; OAuth accounts have none.
  if (user.authProvider === 'local') {
    if (!password) {
      throw new ApiError(400, 'Password is required to delete your account.');
    }
    if (!(await user.comparePassword(password))) {
      throw new ApiError(401, 'Password is incorrect.');
    }
  }

  // Fully cancel (not just cancel-at-period-end) any active subscription —
  // there's no renewal to honor once the account is gone.
  await Subscription.updateOne(
    { user: user._id, status: 'active' },
    { status: 'cancelled', cancelledAt: new Date(), cancelAtPeriodEnd: false }
  );

  // Hard-delete collections that are exclusively this user's own private
  // data — nothing else references them, so no cascade risk.
  await RefreshToken.deleteMany({ user: user._id });
  await Notification.deleteMany({ user: user._id });
  await Resume.deleteOne({ user: user._id });

  // Best-effort avatar cleanup — failure here shouldn't block deletion.
  if (user.avatar?.publicId) {
    deleteFromCloudinary(user.avatar.publicId, 'image').catch((err) =>
      logger.error(`Failed to delete avatar ${user.avatar.publicId} during account deletion: ${err.message}`)
    );
  }

  // Anonymize the User doc itself. Enrollment.student, Certificate.student,
  // Payment.user, and Course.instructor keep pointing at this same _id, so
  // course access, certificate verification, and payment history all
  // continue to resolve correctly — just displaying "Deleted User".
  user.firstName = 'Deleted';
  user.lastName = 'User';
  user.email = `deleted-${user._id}@skillsphere.deleted`;
  user.password = crypto.randomBytes(32).toString('hex'); // unusable, unknown to anyone
  user.avatar = { url: '', publicId: '' };
  user.bio = '';
  user.headline = '';
  user.location = '';
  user.skills = [];
  user.socialLinks = {};
  user.googleId = null;
  user.isActive = false;
  user.deletedAt = new Date();
  await user.save({ validateBeforeSave: false });

  await RefreshToken.updateMany({ user: user._id, revokedAt: null }, { revokedAt: new Date() });

  res.clearCookie('accessToken', { httpOnly: true, secure: env.cookieSecure, sameSite: crossSiteCookie });
  res.clearCookie('refreshToken', { httpOnly: true, secure: env.cookieSecure, sameSite: crossSiteCookie, path: '/api/v1/auth' });

  res.status(200).json(new ApiResponse(200, null, 'Your account has been deleted.'));
};

const deleteMe = asyncHandler(deleteMeHandler);

module.exports = {
  register,
  login,
  refresh,
  logout,
  logoutAll,
  getMe,
  updateMe,
  verifyEmail,
  resendVerificationEmail,
  forgotPassword,
  resetPassword,
  changePassword,
  deleteMe,
  // exported only for unit testing the handler logic directly, without
  // needing to simulate Express's asyncHandler/next-callback plumbing
  _deleteMe: deleteMeHandler,
};