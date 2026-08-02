const Razorpay = require('razorpay');
const { env } = require('./env');

let instance = null;

function getRazorpay() {
  if (!instance) {
    if (!env.razorpay.keyId || !env.razorpay.keySecret) {
      throw new Error('Razorpay credentials not configured. Set RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in .env');
    }
    instance = new Razorpay({
      key_id: env.razorpay.keyId,
      key_secret: env.razorpay.keySecret,
    });
  }
  return instance;
}

module.exports = { getRazorpay };
