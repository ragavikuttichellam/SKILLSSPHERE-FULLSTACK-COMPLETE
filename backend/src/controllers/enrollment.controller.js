const { Course } = require('../models/Course');
const Lesson = require('../models/Lesson');
const Enrollment = require('../models/Enrollment');
const ApiError = require('../utils/ApiError');
const ApiResponse = require('../utils/ApiResponse');
const asyncHandler = require('../utils/asyncHandler');

// ── POST /api/v1/courses/:id/enroll ──────────────────────────────────────────
/**
 * Enrolls the current user in a course. Free courses enroll immediately;
 * paid courses are rejected here with a clear signal to the frontend to
 * route through the Billing module (Module 3) instead, once it exists.
 */
const enrollInCourse = asyncHandler(async (req, res) => {
  const course = await Course.findById(req.params.id);
  if (!course || course.status !== 'published') {
    throw new ApiError(404, 'Course not found or not currently available.');
  }

  if (req.user.role !== 'student') {
    throw new ApiError(403, 'Only student accounts can enroll in courses.');
  }

  const existing = await Enrollment.findOne({ student: req.user._id, course: course._id });
  if (existing) {
    throw new ApiError(409, 'You are already enrolled in this course.');
  }

  const effectivePrice = course.effectivePrice();
  if (effectivePrice > 0) {
    throw new ApiError(
      402,
      'This is a paid course. Please complete checkout to enroll.',
      [{ field: 'price', message: `Course price is ₹${effectivePrice}. Use the billing checkout flow.` }]
    );
  }

  const enrollment = await Enrollment.create({
    student: req.user._id,
    course: course._id,
    source: 'free',
  });

  // Atomic increment — course.enrolledCount += 1; course.save() would be a
  // read-modify-write race: two concurrent enrollments could both read the
  // same starting count and one increment would be lost. $inc is atomic at
  // the database level, matching the pattern already used for paid
  // enrollments in billing.controller.js.
  await Course.findByIdAndUpdate(course._id, { $inc: { enrolledCount: 1 } });

  res.status(201).json(new ApiResponse(201, { enrollment }, 'Enrolled successfully! Happy learning.'));
});

// ── GET /api/v1/courses/:id/learning ──────────────────────────────────────────
/**
 * The "classroom" view — full lesson content (video URLs, resources) plus
 * the student's own progress. Strictly gated: only an active enrollment
 * unlocks this data, regardless of role (even the instructor who owns the
 * course must view it through the public detail page, not this endpoint,
 * unless they also separately enroll).
 */
const getLearningData = asyncHandler(async (req, res) => {
  const course = await Course.findById(req.params.id).populate(
    'instructor',
    'firstName lastName avatar'
  );
  if (!course) throw new ApiError(404, 'Course not found.');

  const enrollment = await Enrollment.findOne({ student: req.user._id, course: course._id });
  if (!enrollment) {
    throw new ApiError(403, 'You must be enrolled in this course to access its content.');
  }

  const lessons = await Lesson.find({ courseId: course._id }).sort({ order: 1 });

  const completedLessonIds = new Set(enrollment.completedLessons.map((c) => c.lesson.toString()));

  const lessonsWithStatus = lessons.map((lesson) => ({
    ...lesson.toObject(),
    isCompleted: completedLessonIds.has(lesson._id.toString()),
  }));

  res.status(200).json(
    new ApiResponse(200, {
      course: {
        _id: course._id,
        title: course.title,
        slug: course.slug,
        instructor: course.instructor,
      },
      lessons: lessonsWithStatus,
      progress: enrollment.progress,
      lastWatchedLesson: enrollment.lastWatchedLesson,
      certificateEligible: enrollment.certificateEligible,
    })
  );
});

// ── PATCH /api/v1/courses/:id/progress ────────────────────────────────────────
/**
 * Marks a lesson complete (or incomplete) and recalculates the enrollment's
 * overall progress percentage + certificate eligibility. Also updates
 * lastWatchedLesson so "Continue learning" can resume exactly where the
 * student left off.
 */
const updateProgress = asyncHandler(async (req, res) => {
  const { lessonId, completed } = req.body;

  const course = await Course.findById(req.params.id);
  if (!course) throw new ApiError(404, 'Course not found.');

  const enrollment = await Enrollment.findOne({ student: req.user._id, course: course._id });
  if (!enrollment) {
    throw new ApiError(403, 'You must be enrolled in this course to update progress.');
  }

  const lesson = await Lesson.findOne({ _id: lessonId, courseId: course._id });
  if (!lesson) {
    throw new ApiError(404, 'Lesson not found in this course.');
  }

  const totalLessons = await Lesson.countDocuments({ courseId: course._id });

  // Atomic update via an aggregation-pipeline $set (MongoDB 4.2+): the array
  // mutation (add/remove this lesson), the resulting progress %, and
  // certificateEligible are all computed and written in a single database
  // operation. This replaces the previous read-modify-write pattern
  // (enrollment.completedLessons.push/splice(); await enrollment.save())
  // which could lose an update if the same student completed two lessons
  // in quick succession (e.g. two open tabs) — both requests would read the
  // same starting array, and whichever saved last would silently overwrite
  // the other's change. There is no equivalent race window here: MongoDB
  // applies the whole pipeline atomically against the current document.
  const updated = await Enrollment.findOneAndUpdate(
    { _id: enrollment._id },
    [
      {
        $set: {
          completedLessons: completed
            ? {
                $cond: [
                  { $in: [lesson._id, '$completedLessons.lesson'] },
                  '$completedLessons',
                  { $concatArrays: ['$completedLessons', [{ lesson: lesson._id, completedAt: new Date() }]] },
                ],
              }
            : {
                $filter: {
                  input: '$completedLessons',
                  as: 'cl',
                  cond: { $ne: ['$$cl.lesson', lesson._id] },
                },
              },
          lastWatchedLesson: lesson._id,
          lastWatchedAt: new Date(),
        },
      },
      {
        $set: {
          progress: {
            $cond: [
              { $lte: [totalLessons, 0] },
              0,
              { $min: [100, { $round: [{ $multiply: [{ $divide: [{ $size: '$completedLessons' }, totalLessons] }, 100] }, 0] }] },
            ],
          },
        },
      },
      {
        $set: {
          certificateEligible: { $eq: ['$progress', 100] },
        },
      },
    ],
    { new: true }
  );

  res.status(200).json(
    new ApiResponse(200, {
      progress: updated.progress,
      certificateEligible: updated.certificateEligible,
      completedLessons: updated.completedLessons,
    }, 'Progress updated.')
  );
});

// ── GET /api/v1/enrollments/mine ──────────────────────────────────────────────
/** Student's own enrolled courses — powers "My Courses" / dashboard "Continue learning". */
const getMyEnrollments = asyncHandler(async (req, res) => {
  const enrollments = await Enrollment.find({ student: req.user._id })
    .populate({
      path: 'course',
      select: 'title slug thumbnail category level instructor duration',
      populate: { path: 'instructor', select: 'firstName lastName' },
    })
    .populate('lastWatchedLesson', 'title order')
    .sort({ updatedAt: -1 });

  res.status(200).json(new ApiResponse(200, { enrollments }));
});

module.exports = {
  enrollInCourse,
  getLearningData,
  updateProgress,
  getMyEnrollments,
};
