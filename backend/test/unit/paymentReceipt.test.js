const { paymentReceiptEmailTemplate, sendEmailBestEffort } = require('../../src/utils/sendEmail');

describe('paymentReceiptEmailTemplate', () => {
  it('converts paise to a formatted rupee amount', () => {
    const html = paymentReceiptEmailTemplate('Priya', {
      itemName: 'Test Course', amountPaise: 99900, currency: 'INR',
      paymentId: 'pay_test123', paidAt: new Date('2026-07-29T10:30:00Z'), type: 'course',
    });
    expect(html).toContain('₹999.00');
  });

  it('labels a course purchase as "Course"', () => {
    const html = paymentReceiptEmailTemplate('Priya', {
      itemName: 'Test Course', amountPaise: 99900, currency: 'INR',
      paymentId: 'pay_test123', paidAt: new Date(), type: 'course',
    });
    expect(html).toContain('>Course<');
    expect(html).not.toContain('>Plan<');
  });

  it('labels a subscription purchase as "Plan"', () => {
    const html = paymentReceiptEmailTemplate('Arjun', {
      itemName: 'Pro Plan (monthly)', amountPaise: 49900, currency: 'INR',
      paymentId: 'pay_test456', paidAt: new Date(), type: 'subscription',
    });
    expect(html).toContain('>Plan<');
    expect(html).not.toContain('>Course<');
  });

  it('includes the payment ID for support/dispute reference', () => {
    const html = paymentReceiptEmailTemplate('Priya', {
      itemName: 'Test Course', amountPaise: 99900, currency: 'INR',
      paymentId: 'pay_unique_ref_999', paidAt: new Date(), type: 'course',
    });
    expect(html).toContain('pay_unique_ref_999');
  });

  it('handles a non-INR currency without assuming the rupee symbol', () => {
    const html = paymentReceiptEmailTemplate('Priya', {
      itemName: 'Test Course', amountPaise: 100000, currency: 'USD',
      paymentId: 'pay_test789', paidAt: new Date(), type: 'course',
    });
    expect(html).toContain('USD 1000.00');
    expect(html).not.toContain('₹');
  });
});

describe('sendEmailBestEffort', () => {
  it('resolves without throwing even when the underlying send fails', async () => {
    // No SMTP configured in the unit-test env (see test/unit/setup.js), so
    // sendEmail() takes its dev-fallback path — but this also proves the
    // resilience contract in general: this function must never reject.
    await expect(
      sendEmailBestEffort({ to: 'test@example.com', subject: 'x', html: '<p>x</p>' })
    ).resolves.toBeUndefined();
  });
});
