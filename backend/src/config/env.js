
/**
 * Centralized environment configuration.
 * Import `env` anywhere instead of touching `process.env` directly —
 * this guarantees every required variables exist and are the right shape
 * before the app boots, instead of crashing midway through a request.
 */
require('dotenv').config();

const required = ['MONGO_URI', 'JWT_ACCESS_SECRET', 'JWT_REFRESH_SECRET'];
const requiredInProd = ['CLIENT_URL', 'SMTP_HOST', 'SMTP_USER', 'SMTP_PASS'];

function isMissing(value) {
  return value == null || String(value).trim() === '';
}

function getMissing(vars) {
  return vars.filter((key) => isMissing(process.env[key]));
}

function assertUrl(value, name) {
  try {
    new URL(value);
  } catch {
    throw new Error(`${name} must be a valid URL. Received: ${value}`);
  }
}

function assertSecret(name, value) {
  if (String(value).trim().length < 32) {
    throw new Error(`${name} must be at least 32 characters long.`);
  }
}

function assertEnv() {
  const missing = getMissing(required);
  if (process.env.NODE_ENV === 'production') {
    missing.push(...getMissing(requiredInProd));
  }

  if (missing.length > 0) {
    // eslint-disable-next-line no-console
    console.error(
      `\n❌ Missing required environment variables: ${missing.join(', ')}\n` +
      `   Copy backend/.env.example to backend/.env and fill these in.\n`
    );
    process.exit(1);
  }

  if (process.env.NODE_ENV === 'production') {
    assertUrl(process.env.CLIENT_URL, 'CLIENT_URL');
    assertSecret('JWT_ACCESS_SECRET', process.env.JWT_ACCESS_SECRET);
    assertSecret('JWT_REFRESH_SECRET', process.env.JWT_REFRESH_SECRET);
    // NOTE: SMTP_USER/PASS are just an email + app password, not
    // high-entropy secrets — the 32-char "secret strength" rule doesn't
    // apply here (e.g. a Gmail App Password is 16 chars). They're already
    // guaranteed non-empty by the `required`/`requiredInProd` check above.
  }
}

const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  isProd: process.env.NODE_ENV === 'production',
  port: parseInt(process.env.PORT, 10) || 5000,
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',

  mongoUri: process.env.MONGO_URI,

  jwt: {
    accessSecret: process.env.JWT_ACCESS_SECRET,
    accessExpiry: process.env.JWT_ACCESS_EXPIRY || '15m',
    refreshSecret: process.env.JWT_REFRESH_SECRET,
    refreshExpiry: process.env.JWT_REFRESH_EXPIRY || '30d',
  },

  cookieSecure: process.env.COOKIE_SECURE === 'true',

  google: {
    clientId: process.env.GOOGLE_CLIENT_ID,
    clientSecret: process.env.GOOGLE_CLIENT_SECRET,
    callbackUrl: process.env.GOOGLE_CALLBACK_URL,
  },

  smtp: {
    host: process.env.SMTP_HOST,
    port: parseInt(process.env.SMTP_PORT, 10) || 587,
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
    from: process.env.EMAIL_FROM || 'SkillSphere <no-reply@skillsphere.com>',
  },

  cloudinary: {
    cloudName: process.env.CLOUDINARY_CLOUD_NAME,
    apiKey: process.env.CLOUDINARY_API_KEY,
    apiSecret: process.env.CLOUDINARY_API_SECRET,
  },

  razorpay: {
    keyId: process.env.RAZORPAY_KEY_ID,
    keySecret: process.env.RAZORPAY_KEY_SECRET,
    webhookSecret: process.env.RAZORPAY_WEBHOOK_SECRET,
  },

  ai: {
    openaiKey: process.env.OPENAI_API_KEY,
    geminiKey: process.env.GEMINI_API_KEY,
  },

  rateLimit: {
    windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS, 10) || 15 * 60 * 1000,
    max: parseInt(process.env.RATE_LIMIT_MAX, 10) || 200,
  },
};

module.exports = { env, assertEnv };