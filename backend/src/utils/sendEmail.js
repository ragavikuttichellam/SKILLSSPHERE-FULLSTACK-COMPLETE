const nodemailer = require('nodemailer');
const { env } = require('../config/env');
const logger = require('./logger');

let transporter = null;

function getTransporter() {
  if (transporter) return transporter;
  if (!env.smtp.user || !env.smtp.pass) {
    logger.warn('⚠️  SMTP not configured — emails will be logged to console instead of sent.');
    return null;
  }
  transporter = nodemailer.createTransport({
    host: env.smtp.host,
    port: env.smtp.port,
    secure: env.smtp.port === 465,
    auth: { user: env.smtp.user, pass: env.smtp.pass },
  });
  return transporter;
}

/**
 * Sends an email, or — if SMTP isn't configured (e.g. local dev) — logs the
 * content to the console so you can still copy the reset link manually.
 */
async function sendEmail({ to, subject, html }) {
  const t = getTransporter();
  if (!t) {
    logger.info(`\n📧 [DEV EMAIL] To: ${to}\nSubject: ${subject}\n${html}\n`);
    return { dev: true };
  }
  return t.sendMail({ from: env.smtp.from, to, subject, html });
}

// Email delivery is a best-effort side effect of the flows that call this —
// the underlying database change (account created, token saved, payment
// verified) already succeeded before this runs. If SMTP is down or
// misconfigured, the request should still succeed from the client's point
// of view rather than surfacing a 500 that makes a successful operation
// look failed.
async function sendEmailBestEffort(payload) {
  try {
    await sendEmail(payload);
  } catch (err) {
    logger.error(`Failed to send email to ${payload.to}: ${err.message}`);
  }
}

function verificationEmailTemplate(name, verifyUrl) {
  return `
    <div style="font-family:sans-serif;max-width:480px;margin:0 auto">
      <h2 style="color:#6C47FF">Welcome to SkillSphere, ${name}! 🎉</h2>
      <p>Please verify your email address to activate your account.</p>
      <a href="${verifyUrl}" style="background:#6C47FF;color:#fff;padding:10px 24px;border-radius:8px;text-decoration:none;display:inline-block">Verify Email</a>
      <p style="color:#888;font-size:12px;margin-top:16px">If you didn't create this account, you can ignore this email.</p>
    </div>`;
}

function resetPasswordEmailTemplate(name, resetUrl) {
  return `
    <div style="font-family:sans-serif;max-width:480px;margin:0 auto">
      <h2 style="color:#6C47FF">Reset your password</h2>
      <p>Hi ${name}, we received a request to reset your SkillSphere password. This link expires in 15 minutes.</p>
      <a href="${resetUrl}" style="background:#6C47FF;color:#fff;padding:10px 24px;border-radius:8px;text-decoration:none;display:inline-block">Reset Password</a>
      <p style="color:#888;font-size:12px;margin-top:16px">If you didn't request this, you can safely ignore this email — your password will not change.</p>
    </div>`;
}

function paymentReceiptEmailTemplate(name, { itemName, amountPaise, currency, paymentId, paidAt, type }) {
  const amountDisplay = `${currency === 'INR' ? '₹' : currency + ' '}${(amountPaise / 100).toFixed(2)}`;
  const paidAtDisplay = new Date(paidAt).toLocaleString('en-IN', {
    dateStyle: 'medium', timeStyle: 'short',
  });
  return `
    <div style="font-family:sans-serif;max-width:480px;margin:0 auto">
      <h2 style="color:#6C47FF">Payment received ✅</h2>
      <p>Hi ${name}, thanks for your payment — here's your receipt.</p>
      <table style="width:100%;border-collapse:collapse;margin:16px 0;font-size:14px">
        <tr><td style="padding:6px 0;color:#888">${type === 'subscription' ? 'Plan' : 'Course'}</td><td style="padding:6px 0;text-align:right">${itemName}</td></tr>
        <tr><td style="padding:6px 0;color:#888">Amount</td><td style="padding:6px 0;text-align:right;font-weight:bold">${amountDisplay}</td></tr>
        <tr><td style="padding:6px 0;color:#888">Payment ID</td><td style="padding:6px 0;text-align:right">${paymentId}</td></tr>
        <tr><td style="padding:6px 0;color:#888">Date</td><td style="padding:6px 0;text-align:right">${paidAtDisplay}</td></tr>
      </table>
      <p style="color:#888;font-size:12px;margin-top:16px">Keep this email as your receipt. If you have any questions about this charge, reply to this email.</p>
    </div>`;
}

module.exports = {
  sendEmail,
  sendEmailBestEffort,
  verificationEmailTemplate,
  resetPasswordEmailTemplate,
  paymentReceiptEmailTemplate,
};
