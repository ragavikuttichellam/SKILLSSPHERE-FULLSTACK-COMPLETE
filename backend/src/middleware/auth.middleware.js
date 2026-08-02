const { User } = require('../models/User');
const { verifyAccessToken } = require('../utils/tokens');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');

// password/emailVerificationToken/passwordResetToken are `select: false` at
// the schema level already, so a plain findById safely excludes them. This
// only needs to add back passwordChangedAt (also select:false by default,
// but required by changedPasswordAfter() below) — NOT re-list every other
// field, which would silently exclude anything not named here (that's what
// was happening: avatar, bio, headline, plan, etc. were all missing from
// req.user on every request, not just login).
const authUserProjection = '+passwordChangedAt';

/**
 * Reads the access token from either the Authorization header
 * (`Bearer <token>`) or the httpOnly `accessToken` cookie, verifies it,
 * loads the user, and attaches it to `req.user`. Rejects suspended
 * accounts and tokens issued before a password change.
 */
const verifyJWT = asyncHandler(async (req, res, next) => {
  const headerToken = req.headers.authorization?.startsWith('Bearer ')
    ? req.headers.authorization.split(' ')[1]
    : null;
  const token = headerToken || req.cookies?.accessToken;

  if (!token) {
    throw new ApiError(401, 'Authentication required. Please log in.');
  }

  let decoded;
  try {
    decoded = verifyAccessToken(token);
  } catch (err) {
    const message =
      err.name === 'TokenExpiredError'
        ? 'Session expired. Please refresh your token or log in again.'
        : 'Invalid authentication token.';
    throw new ApiError(401, message);
  }

  const user = await User.findById(decoded.sub).select(authUserProjection);
  if (!user) {
    throw new ApiError(401, 'The account for this token no longer exists.');
  }

  if (!user.isActive) {
    throw new ApiError(403, 'Your account has been suspended. Contact support for details.');
  }

  if (user.changedPasswordAfter(decoded.iat)) {
    throw new ApiError(401, 'Password was recently changed. Please log in again.');
  }

  req.user = user;
  next();
});

/**
 * Requires the authenticated user to have a verified email address.
 * This is used for protected application-level routes while still allowing
 * auth-related routes such as resend verification, logout, and profile
 * access for unverified users.
 */
const requireEmailVerified = (req, res, next) => {
  if (!req.user) {
    return next(new ApiError(401, 'Authentication required.'));
  }

  if (!req.user.isEmailVerified) {
    return next(new ApiError(403, 'Email address not verified. Please verify your email to access this resource.'));
  }

  next();
};

/**
 * Restricts a route to one or more roles. Must run after verifyJWT.
 * Usage: router.delete('/courses/:id', verifyJWT, requireRole('admin'), ...)
 */
const requireRole = (...roles) => (req, res, next) => {
  if (!req.user) {
    return next(new ApiError(401, 'Authentication required.'));
  }
  if (!roles.includes(req.user.role)) {
    return next(new ApiError(403, `This action requires one of these roles: ${roles.join(', ')}.`));
  }
  next();
};

/**
 * Like verifyJWT, but doesn't reject when no token is present — it just
 * leaves req.user undefined. Useful for endpoints that behave differently
 * for logged-in vs anonymous users (e.g. public course listing with
 * "is this in my wishlist" flags when authenticated).
 */
const attachUserIfPresent = asyncHandler(async (req, res, next) => {
  const headerToken = req.headers.authorization?.startsWith('Bearer ')
    ? req.headers.authorization.split(' ')[1]
    : null;
  const token = headerToken || req.cookies?.accessToken;

  if (!token) return next();

  try {
    const decoded = verifyAccessToken(token);
    const user = await User.findById(decoded.sub).select(authUserProjection);
    if (user && user.isActive && !user.changedPasswordAfter(decoded.iat)) {
      req.user = user;
    }
  } catch {
    // Invalid/expired token on an optional-auth route — just proceed as anonymous.
  }
  next();
});

module.exports = { verifyJWT, requireEmailVerified, requireRole, attachUserIfPresent };
