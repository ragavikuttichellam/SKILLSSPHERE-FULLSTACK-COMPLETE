const express = require('express');
const adminController = require('../controllers/admin.controller');
const { verifyJWT, requireEmailVerified, requireRole } = require('../middleware/auth.middleware');
const validate = require('../middleware/validate.middleware');
const { reasonSchema, refundPaymentSchema } = require('../validators/misc.validator');

const router = express.Router();
router.use(verifyJWT, requireEmailVerified, requireRole('admin'));

router.get('/stats', adminController.getStats);
router.get('/pending-courses', adminController.getPendingCourses);
router.get('/recent-users', adminController.getRecentUsers);
router.get('/users', adminController.getAllUsers);
router.get('/courses', adminController.getAllCourses);
router.get('/payments', adminController.getAllPayments);
router.patch('/courses/:id/approve', adminController.approveCourse);
router.patch('/courses/:id/reject', validate(reasonSchema), adminController.rejectCourse);
router.patch('/users/:id/suspend', validate(reasonSchema), adminController.suspendUser);
router.post('/payments/:id/refund', validate(refundPaymentSchema), adminController.refundPayment);

module.exports = router;
