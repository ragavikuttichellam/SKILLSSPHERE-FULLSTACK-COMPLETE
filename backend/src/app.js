const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const cookieParser = require('cookie-parser');
const mongoSanitize = require('express-mongo-sanitize');
const xss = require('xss-clean');
const hpp = require('hpp');
const compression = require('compression');
const morgan = require('morgan');

const { env } = require('./config/env');
const routes = require('./routes');
const errorMiddleware = require('./middleware/error.middleware');
const { apiLimiter } = require('./middleware/rateLimit.middleware');
const ApiError = require('./utils/ApiError');
const logger = require('./utils/logger');

const app = express();

// Required behind any reverse proxy / load balancer (Render, Railway, Heroku,
// Nginx, AWS ALB, Cloudflare, etc.) so req.ip reflects the real client IP
// instead of the proxy's IP. Without this, express-rate-limit below would
// bucket every user behind the proxy together under one IP — either locking
// everyone out together or making the login/register rate limiter useless.
// `1` trusts exactly one hop (the proxy in front of this server); adjust if
// you sit behind more than one hop (e.g. CDN + load balancer).
if (env.isProd) {
  app.set('trust proxy', 1);
}

// ── Security headers ─────────────────────────────────────────────────────────
app.use(helmet());

// ── CORS ──────────────────────────────────────────────────────────────────────
app.use(
  cors({
    origin: env.clientUrl,
    credentials: true, // required so httpOnly auth cookies are sent cross-origin
  })
);

// ── Body & cookie parsing ──────────────────────────────────────────────────────
// The Razorpay webhook needs the raw body bytes to verify the HMAC signature.
// express.raw() is scoped ONLY to that path so it doesn't interfere with
// express.json() on every other route. The raw Buffer is exposed as req.rawBody.
app.use(
  '/api/v1/billing/webhook',
  express.raw({ type: '*/*', limit: '1mb' }),
  (req, res, next) => {
    req.rawBody = req.body ? req.body.toString() : '';
    next();
  }
);
app.use(express.json({ limit: '10kb' })); // small limit — large payloads (video, etc) go via Cloudinary direct upload
app.use(express.urlencoded({ extended: true, limit: '10kb' }));
app.use(cookieParser());
app.use(compression());

// ── Sanitization against NoSQL injection & XSS ───────────────────────────────
app.use(mongoSanitize());
app.use(xss());
app.use(hpp());

// ── Request logging ───────────────────────────────────────────────────────────
app.use(
  morgan('combined', {
    stream: { write: (message) => logger.http ? logger.http(message.trim()) : logger.info(message.trim()) },
    skip: () => env.nodeEnv === 'test',
  })
);

// ── Rate limiting (general) ───────────────────────────────────────────────────
app.use('/api', apiLimiter);

// ── Routes ─────────────────────────────────────────────────────────────────────
app.use('/api/v1', routes);

// ── 404 handler ───────────────────────────────────────────────────────────────
app.use((req, res, next) => {
  next(new ApiError(404, `Route not found: ${req.method} ${req.originalUrl}`));
});

// ── Centralized error handler (must be last) ──────────────────────────────────
app.use(errorMiddleware);

module.exports = app;
