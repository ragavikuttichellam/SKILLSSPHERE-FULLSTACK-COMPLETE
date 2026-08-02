const crypto = require('crypto');
const { _verifySignature: verifySignature } = require('../../src/controllers/billing.controller');

function computeValidSignature(orderId, paymentId, secret) {
  return crypto.createHmac('sha256', secret).update(`${orderId}|${paymentId}`).digest('hex');
}

describe('billing.controller — payment signature verification', () => {
  const secret = process.env.RAZORPAY_KEY_SECRET;
  const orderId = 'order_test123';
  const paymentId = 'pay_test456';

  it('accepts a correctly computed signature', () => {
    const signature = computeValidSignature(orderId, paymentId, secret);
    expect(verifySignature(orderId, paymentId, signature)).toBe(true);
  });

  it('rejects a tampered signature', () => {
    const signature = computeValidSignature(orderId, paymentId, secret);
    const tampered = signature.slice(0, -1) + (signature.slice(-1) === 'a' ? 'b' : 'a');
    expect(verifySignature(orderId, paymentId, tampered)).toBe(false);
  });

  it('rejects a signature computed for a different order/payment pair', () => {
    const signature = computeValidSignature('order_other', paymentId, secret);
    expect(verifySignature(orderId, paymentId, signature)).toBe(false);
  });

  it('rejects a signature computed with the wrong secret', () => {
    const signature = computeValidSignature(orderId, paymentId, 'wrong_secret');
    expect(verifySignature(orderId, paymentId, signature)).toBe(false);
  });

  // Regression test for the specific bug this round fixed: a plain === check
  // on hex strings would throw (or behave unpredictably) rather than cleanly
  // reject non-string / malformed input. timingSafeEqual requires matching
  // buffer lengths, so mismatched-length input must return false, not throw.
  it('rejects malformed / non-hex signature input without throwing', () => {
    expect(() => verifySignature(orderId, paymentId, 'not-valid-hex!!')).not.toThrow();
    expect(verifySignature(orderId, paymentId, 'not-valid-hex!!')).toBe(false);
  });

  it('rejects missing signature without throwing', () => {
    expect(() => verifySignature(orderId, paymentId, undefined)).not.toThrow();
    expect(verifySignature(orderId, paymentId, undefined)).toBe(false);
  });

  it('rejects an empty string signature', () => {
    expect(verifySignature(orderId, paymentId, '')).toBe(false);
  });
});
