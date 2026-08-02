import api from './axios';

export const billingApi = {
  // Course purchase
  createCourseOrder: (courseId) => api.post('/billing/course/order', { courseId }),
  verifyCoursePayment: (payload) => api.post('/billing/course/verify', payload),

  // Plan subscription
  createPlanOrder: (plan) => api.post('/billing/plan/order', { plan }),
  verifyPlanPayment: (payload) => api.post('/billing/plan/verify', payload),

  // Subscription management
  getSubscription: () => api.get('/billing/subscription'),
  cancelSubscription: () => api.post('/billing/subscription/cancel'),

  // Invoice history
  getInvoices: () => api.get('/billing/invoices'),
};
