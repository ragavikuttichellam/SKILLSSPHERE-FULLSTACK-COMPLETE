const ApiError = require('./ApiError');

/**
 * Validates a refund request against a payment's current refund state and
 * returns the exact amount (in paise) to refund. Throws ApiError for any
 * invalid request rather than silently clamping — refunds involve real
 * money, so an ambiguous request should fail loudly, not guess.
 *
 * @param {{amount: number, refundedAmount: number}} payment
 * @param {number|undefined} requestedAmount - paise; omitted = full remaining refund
 */
function computeRefundAmount(payment, requestedAmount) {
  const remaining = payment.amount - (payment.refundedAmount || 0);

  if (remaining <= 0) {
    throw new ApiError(409, 'This payment has already been fully refunded.');
  }

  if (requestedAmount === undefined || requestedAmount === null) {
    return remaining; // full refund of whatever's left
  }

  if (!Number.isInteger(requestedAmount) || requestedAmount <= 0) {
    throw new ApiError(400, 'Refund amount must be a positive whole number of paise.');
  }

  if (requestedAmount > remaining) {
    throw new ApiError(
      400,
      `Refund amount (${requestedAmount}) exceeds the remaining refundable amount (${remaining}).`
    );
  }

  return requestedAmount;
}

/**
 * Determines the payment's new status after a refund of `amountRefunded` is
 * applied on top of whatever was already refunded before.
 */
function computeNewPaymentStatus(payment, amountRefunded) {
  const totalRefunded = (payment.refundedAmount || 0) + amountRefunded;
  return totalRefunded >= payment.amount ? 'refunded' : 'partially_refunded';
}

module.exports = { computeRefundAmount, computeNewPaymentStatus };
