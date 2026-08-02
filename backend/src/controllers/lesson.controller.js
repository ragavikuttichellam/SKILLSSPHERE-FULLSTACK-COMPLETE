const { Course } = require('../models/Course');
const Lesson = require('../models/Lesson');
const ApiError = require('../utils/ApiError');
const ApiResponse = require('../utils/ApiResponse');
const asyncHandler = require('../utils/asyncHandler');

/** Recomputes the course's denormalized `duration` (sum of all lesson minutes). */
async function syncCourseDuration(courseId) {
  const lessons = await Lesson.find({ courseId }).select('durationMinutes');
  const totalMinutes = lessons.reduce((sum, l) => sum + (l.durationMinutes || 0), 0);
  await Course.findByIdAndUpdate(courseId, { duration: totalMinutes });
}

/** Loads the course and verifies the requester owns it (or is admin). Throws otherwise. */
async function assertCourseOwnership(courseId, user) {
  const course = await Course.findById(courseId);
  if (!course) throw new ApiError(404, 'Course not found.');
  const isOwner = course.instructor.equals(user._id);
  if (!isOwner && user.role !== 'admin') {
    throw new ApiError(403, 'You do not have permission to manage lessons for this course.');
  }
  return course;
}

// ── GET /api/v1/courses/:courseId/lessons ─────────────────────────────────────
/** Instructor/admin view of all lessons (including video URLs) for editing. */
const listLessonsForManagement = asyncHandler(async (req, res) => {
  await assertCourseOwnership(req.params.courseId, req.user);
  const lessons = await Lesson.find({ courseId: req.params.courseId }).sort({ order: 1 });
  res.status(200).json(new ApiResponse(200, { lessons }));
});

// ── POST /api/v1/courses/:courseId/lessons ────────────────────────────────────
const createLesson = asyncHandler(async (req, res) => {
  const course = await assertCourseOwnership(req.params.courseId, req.user);

  const existing = await Lesson.findOne({ courseId: course._id, order: req.body.order });
  if (existing) {
    throw new ApiError(409, `A lesson already exists at position ${req.body.order}. Choose a different order.`);
  }

  const lesson = await Lesson.create({ ...req.body, courseId: course._id });

  course.lessons.push(lesson._id);
  await course.save();
  await syncCourseDuration(course._id);

  res.status(201).json(new ApiResponse(201, { lesson }, 'Lesson added.'));
});

// ── PATCH /api/v1/lessons/:id ─────────────────────────────────────────────────
const updateLesson = asyncHandler(async (req, res) => {
  const lesson = await Lesson.findById(req.params.id);
  if (!lesson) throw new ApiError(404, 'Lesson not found.');

  await assertCourseOwnership(lesson.courseId, req.user);

  if (req.body.order != null && req.body.order !== lesson.order) {
    const clash = await Lesson.findOne({
      courseId: lesson.courseId,
      order: req.body.order,
      _id: { $ne: lesson._id },
    });
    if (clash) {
      throw new ApiError(409, `A lesson already exists at position ${req.body.order}.`);
    }
  }

  Object.assign(lesson, req.body);
  await lesson.save();
  await syncCourseDuration(lesson.courseId);

  res.status(200).json(new ApiResponse(200, { lesson }, 'Lesson updated.'));
});

// ── DELETE /api/v1/lessons/:id ─────────────────────────────────────────────────
const deleteLesson = asyncHandler(async (req, res) => {
  const lesson = await Lesson.findById(req.params.id);
  if (!lesson) throw new ApiError(404, 'Lesson not found.');

  const course = await assertCourseOwnership(lesson.courseId, req.user);

  course.lessons = course.lessons.filter((id) => !id.equals(lesson._id));
  await course.save();
  await lesson.deleteOne();
  await syncCourseDuration(course._id);

  res.status(200).json(new ApiResponse(200, null, 'Lesson deleted.'));
});

module.exports = {
  listLessonsForManagement,
  createLesson,
  updateLesson,
  deleteLesson,
};
