const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const crypto = require('crypto');

const { Schema } = mongoose;

const ROLES = ['student', 'instructor', 'admin'];

const socialLinksSchema = new Schema(
  {
    linkedin: { type: String, trim: true, default: '' },
    github: { type: String, trim: true, default: '' },
    twitter: { type: String, trim: true, default: '' },
    website: { type: String, trim: true, default: '' },
  },
  { _id: false }
);

const userSchema = new Schema(
  {
    firstName: { type: String, required: true, trim: true, maxlength: 50 },
    lastName: { type: String, required: true, trim: true, maxlength: 50 },

    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
      match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'Please provide a valid email address'],
    },

    // Not selected by default on queries — must explicitly .select('+password')
    password: {
      type: String,
      minlength: 8,
      select: false,
      // Required only for credential-based accounts; OAuth users have no password.
      required: function () {
        return this.authProvider === 'local';
      },
    },

    authProvider: { type: String, enum: ['local', 'google'], default: 'local' },
    googleId: { type: String, default: null, index: true, sparse: true },

    role: { type: String, enum: ROLES, default: 'student', index: true },

    avatar: {
      url: { type: String, default: '' },
      publicId: { type: String, default: '' }, // Cloudinary asset id, for deletion on re-upload
    },

    bio: { type: String, maxlength: 500, default: '' },
    headline: { type: String, maxlength: 120, default: '' }, // e.g. "Full Stack Developer | React · Node.js"
    location: { type: String, maxlength: 120, default: '' },
    skills: [{ type: String, trim: true }],
    socialLinks: { type: socialLinksSchema, default: () => ({}) },

    isEmailVerified: { type: Boolean, default: false },
    emailVerificationToken: { type: String, select: false },
    emailVerificationExpires: { type: Date, select: false },

    passwordResetToken: { type: String, select: false },
    passwordResetExpires: { type: Date, select: false },
    passwordChangedAt: { type: Date, select: false },

    isActive: { type: Boolean, default: true }, // false = suspended by admin
    suspendedReason: { type: String, default: '' },

    // Set when the user deletes their own account. The document itself is
    // anonymized rather than removed (see auth.controller#deleteMe) so that
    // Enrollment/Certificate/Payment/Course references stay intact — this
    // flag is what lets the rest of the app treat the account as gone.
    deletedAt: { type: Date, default: null },

    lastLoginAt: { type: Date },
    lastLoginIp: { type: String },

    // Gamification snapshot — full detail lives in a separate module/collection later,
    // but a denormalized summary here keeps dashboard reads cheap.
    xp: { type: Number, default: 0 },
    level: { type: Number, default: 1 },
    streakDays: { type: Number, default: 0 },
    lastStreakDate: { type: Date },

    // Instructor-specific fields (ignored for students/admins)
    instructorProfile: {
      isApproved: { type: Boolean, default: false },
      appliedAt: { type: Date },
      expertise: [{ type: String }],
      payoutDetails: {
        accountHolderName: String,
        accountNumber: String,
        ifsc: String,
      },
    },

    // Subscription summary — full billing detail lives in Subscription/Payment
    // models added in the Billing module; this is a cheap denormalized cache
    // so auth/me responses don't need a join on every request.
    plan: { type: String, enum: ['free', 'pro', 'premium'], default: 'free' },
    planExpiresAt: { type: Date },
  },
  { timestamps: true }
);

// ── Indexes ──────────────────────────────────────────────────────────────
userSchema.index({ firstName: 'text', lastName: 'text', email: 'text' });

// ── Hooks ────────────────────────────────────────────────────────────────
userSchema.pre('save', async function (next) {
  if (!this.isModified('password') || !this.password) return next();
  this.password = await bcrypt.hash(this.password, 12);
  // Skip on brand new docs — only matters for invalidating existing JWTs on change.
  if (!this.isNew) this.passwordChangedAt = new Date(Date.now() - 1000);
  next();
});

// ── Instance methods ─────────────────────────────────────────────────────
userSchema.methods.comparePassword = async function (candidate) {
  if (!this.password) return false;
  return bcrypt.compare(candidate, this.password);
};

userSchema.methods.fullName = function () {
  return `${this.firstName} ${this.lastName}`;
};

/** True if the JWT was issued before the user last changed their password. */
userSchema.methods.changedPasswordAfter = function (jwtIssuedAtSeconds) {
  if (!this.passwordChangedAt) return false;
  const changedAtSeconds = Math.floor(this.passwordChangedAt.getTime() / 1000);
  return jwtIssuedAtSeconds < changedAtSeconds;
};

userSchema.methods.createEmailVerificationToken = function () {
  const rawToken = crypto.randomBytes(32).toString('hex');
  this.emailVerificationToken = crypto.createHash('sha256').update(rawToken).digest('hex');
  this.emailVerificationExpires = Date.now() + 24 * 60 * 60 * 1000; // 24h
  return rawToken; // raw token goes in the email link; hashed version stays in DB
};

userSchema.methods.createPasswordResetToken = function () {
  const rawToken = crypto.randomBytes(32).toString('hex');
  this.passwordResetToken = crypto.createHash('sha256').update(rawToken).digest('hex');
  this.passwordResetExpires = Date.now() + 15 * 60 * 1000; // 15 minutes
  return rawToken;
};

/** Strips sensitive/internal fields before sending a user object to the client. */
userSchema.methods.toSafeJSON = function () {
  const obj = this.toObject();
  delete obj.password;
  delete obj.emailVerificationToken;
  delete obj.emailVerificationExpires;
  delete obj.passwordResetToken;
  delete obj.passwordResetExpires;
  delete obj.passwordChangedAt;
  delete obj.__v;
  return obj;
};

const User = mongoose.model('User', userSchema);

module.exports = { User, ROLES };
