const express = require('express');
const authRoutes = require('./auth.routes');
const courseRoutes = require('./course.routes');
const lessonRoutes = require('./lesson.routes');
const enrollmentRoutes = require('./enrollment.routes');
const billingRoutes = require('./billing.routes');
const aiRoutes = require('./ai.routes');
const jobsRoutes = require('./jobs.routes');
const resumeRoutes = require('./resume.routes');
const certificateRoutes = require('./certificate.routes');
const communityRoutes = require('./community.routes');
const notificationRoutes = require('./notification.routes');
const adminRoutes = require('./admin.routes');
const uploadRoutes = require('./upload.routes');

const router = express.Router();

router.get('/health', (req, res) =>
  res.status(200).json({ success: true, message: 'SkillSphere API is healthy.' })
);

router.use('/auth', authRoutes);
router.use('/courses', courseRoutes);
router.use('/lessons', lessonRoutes);
router.use('/enrollments', enrollmentRoutes);
router.use('/billing', billingRoutes);
router.use('/ai', aiRoutes);
router.use('/jobs', jobsRoutes);
router.use('/resume', resumeRoutes);
router.use('/certificates', certificateRoutes);
router.use('/community', communityRoutes);
router.use('/notifications', notificationRoutes);
router.use('/admin', adminRoutes);
router.use('/uploads', uploadRoutes);

module.exports = router;
