const express = require('express');
const lessonController = require('../controllers/lesson.controller');
const { verifyJWT, requireEmailVerified, requireRole } = require('../middleware/auth.middleware');
const validate = require('../middleware/validate.middleware');
const { updateLessonSchema } = require('../validators/course.validator');

const router = express.Router();

router.use(verifyJWT, requireEmailVerified, requireRole('instructor', 'admin'));

router.patch('/:id', validate(updateLessonSchema), lessonController.updateLesson);
router.delete('/:id', lessonController.deleteLesson);

module.exports = router;
