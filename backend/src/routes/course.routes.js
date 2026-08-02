const express = require('express');
const courseController = require('../controllers/course.controller');
const lessonController = require('../controllers/lesson.controller');
const enrollmentController = require('../controllers/enrollment.controller');

const { verifyJWT, requireEmailVerified, requireRole, attachUserIfPresent } = require('../middleware/auth.middleware');
const validate = require('../middleware/validate.middleware');
const {
  createCourseSchema,
  updateCourseSchema,
  courseQuerySchema,
  createLessonSchema,
  progressSchema,
  reviewSchema,
} = require('../validators/course.validator');

const router = express.Router();

// ── Public catalog (optionally personalized if logged in) ────────────────────
router.get('/', validate(courseQuerySchema, 'query'), courseController.listCourses);
router.get('/:slug', attachUserIfPresent, courseController.getCourseBySlug);

// ── Everything below requires authentication ──────────────────────────────────
router.use(verifyJWT, requireEmailVerified);

// Instructor's own courses (any status) — must come before the generic /:id routes
// below so "mine" isn't accidentally parsed as a course id.
router.get('/instructor/mine', requireRole('instructor', 'admin'), courseController.getMyCourses);

router.post('/', requireRole('instructor', 'admin'), validate(createCourseSchema), courseController.createCourse);
router.patch('/:id', requireRole('instructor', 'admin'), validate(updateCourseSchema), courseController.updateCourse);
router.delete('/:id', requireRole('instructor', 'admin'), courseController.deleteCourse);

// ── Lessons (nested under a course for creation, flat for individual edits) ───
router.get(
  '/:courseId/lessons',
  requireRole('instructor', 'admin'),
  lessonController.listLessonsForManagement
);
router.post(
  '/:courseId/lessons',
  requireRole('instructor', 'admin'),
  validate(createLessonSchema),
  lessonController.createLesson
);

// ── Enrollment & learning ──────────────────────────────────────────────────────
router.post('/:id/enroll', enrollmentController.enrollInCourse);
router.get('/:id/learning', enrollmentController.getLearningData);
router.patch('/:id/progress', validate(progressSchema), enrollmentController.updateProgress);
router.post('/:id/reviews', validate(reviewSchema), courseController.submitReview);

module.exports = router;
