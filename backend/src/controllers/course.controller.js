const { Course } = require('../models/Course');
const Lesson = require('../models/Lesson');
const Enrollment = require('../models/Enrollment');
const Certificate = require('../models/Certificate');
const { deleteFromCloudinary } = require('../config/cloudinary');
const logger = require('../utils/logger');
const ApiError = require('../utils/ApiError');
const ApiResponse = require('../utils/ApiResponse');
const asyncHandler = require('../utils/asyncHandler');

/**
 * Fields safe to expose on public listing/detail responses for users who
 * are NOT enrolled — omits lesson video URLs etc. (those come from the
 * lessons array being populated separately and selectively).
 */
const PUBLIC_COURSE_FIELDS =
  'title slug description subtitle thumbnail category level price discountPrice instructor duration language requirements learningOutcomes tags averageRating ratingsCount enrolledCount status isFeatured createdAt';

// ── GET /api/v1/courses ──────────────────────────────────────────────────────
/**
 * Public course catalog with search, category/level/price filters, and sort.
 * Only ever returns published courses — drafts and pending-review courses
 * are visible only to their owning instructor or admins via separate endpoints.
 */
const listCourses = asyncHandler(async (req, res) => {
  const { page, limit, search, category, level, minPrice, maxPrice, sort, instructor } = req.query;

  const filter = { status: 'published' };
  if (category) filter.category = category;
  if (level) filter.level = level;
  if (instructor) filter.instructor = instructor;
  if (search) filter.$text = { $search: search };
  if (minPrice != null || maxPrice != null) {
    filter.price = {};
    if (minPrice != null) filter.price.$gte = minPrice;
    if (maxPrice != null) filter.price.$lte = maxPrice;
  }

  const sortMap = {
    newest: { createdAt: -1 },
    popular: { enrolledCount: -1 },
    rating: { averageRating: -1 },
    price_low: { price: 1 },
    price_high: { price: -1 },
  };

  const skip = (page - 1) * limit;

  const [courses, total] = await Promise.all([
    Course.find(filter)
      .select(PUBLIC_COURSE_FIELDS)
      .populate('instructor', 'firstName lastName avatar headline')
      .sort(sortMap[sort])
      .skip(skip)
      .limit(limit),
    Course.countDocuments(filter),
  ]);

  res.status(200).json(
    new ApiResponse(200, {
      courses,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    })
  );
});

// ── GET /api/v1/courses/:slug ────────────────────────────────────────────────
/**
 * Public course detail page. Lessons are included as a lightweight outline
 * (title, order, duration, isFreePreview, and id) — never the videoUrl —
 * since this endpoint doesn't know yet if the requester is enrolled.
 * The full lesson content (video URL) is only served via /learning once
 * enrollment is confirmed.
 */
const getCourseBySlug = asyncHandler(async (req, res) => {
  const course = await Course.findOne({ slug: req.params.slug, status: 'published' })
    .select(`${PUBLIC_COURSE_FIELDS} ratings`)
    .populate('instructor', 'firstName lastName avatar headline bio')
    .populate('ratings.user', 'firstName lastName avatar')
    .populate({
      path: 'lessons',
      select: 'title order durationMinutes isFreePreview',
      options: { sort: { order: 1 } },
    });

  if (!course) {
    throw new ApiError(404, 'Course not found.');
  }

  // Newest reviews first — the schema doesn't timestamp-sort embedded
  // subdocuments on its own, and reviewers care most about recent feedback.
  course.ratings.sort((a, b) => b.createdAt - a.createdAt);

  let isEnrolled = false;
  let canReview = false;
  if (req.user) {
    const enrollment = await Enrollment.findOne({ student: req.user._id, course: course._id });
    isEnrolled = !!enrollment;
    const alreadyReviewed = course.ratings.some((r) => r.user?._id?.toString() === req.user._id.toString());
    canReview = isEnrolled && !!enrollment.certificateEligible && !alreadyReviewed;
  }

  res.status(200).json(new ApiResponse(200, { course, isEnrolled, canReview }));
});

// ── POST /api/v1/courses ──────────────────────────────────────────────────────
/** Instructors create courses as drafts; admins can also create directly. */
const createCourse = asyncHandler(async (req, res) => {
  const course = await Course.create({
    ...req.body,
    instructor: req.user._id,
    status: 'draft',
  });

  res.status(201).json(new ApiResponse(201, { course }, 'Course created as a draft.'));
});

// ── PATCH /api/v1/courses/:id ─────────────────────────────────────────────────
/** Only the owning instructor or an admin may update a course. */
const updateCourse = asyncHandler(async (req, res) => {
  const course = await Course.findById(req.params.id);
  if (!course) throw new ApiError(404, 'Course not found.');

  const isOwner = course.instructor.equals(req.user._id);
  if (!isOwner && req.user.role !== 'admin') {
    throw new ApiError(403, 'You do not have permission to edit this course.');
  }

  // Publishing/unpublishing is an admin-only action handled by the Admin module —
  // instructors here may only move draft -> pending_review (submit for approval).
  if (req.body.status === 'pending_review' && course.status !== 'draft') {
    throw new ApiError(400, 'Only draft courses can be submitted for review.');
  }

  // If the thumbnail is being replaced, delete the old Cloudinary asset so
  // it doesn't linger unused. Best-effort — a Cloudinary failure here
  // shouldn't block the course update itself, since the new thumbnail
  // reference is already valid and about to be saved.
  const oldThumbnailPublicId = course.thumbnail?.publicId;
  const replacingThumbnail =
    req.body.thumbnail && oldThumbnailPublicId && req.body.thumbnail.publicId !== oldThumbnailPublicId;

  Object.assign(course, req.body);
  await course.save();

  if (replacingThumbnail) {
    deleteFromCloudinary(oldThumbnailPublicId, 'image').catch((err) =>
      logger.error(`Failed to delete old course thumbnail ${oldThumbnailPublicId}: ${err.message}`)
    );
  }

  res.status(200).json(new ApiResponse(200, { course }, 'Course updated.'));
});

// ── DELETE /api/v1/courses/:id ─────────────────────────────────────────────────
const deleteCourse = asyncHandler(async (req, res) => {
  const course = await Course.findById(req.params.id);
  if (!course) throw new ApiError(404, 'Course not found.');

  const isOwner = course.instructor.equals(req.user._id);
  if (!isOwner && req.user.role !== 'admin') {
    throw new ApiError(403, 'You do not have permission to delete this course.');
  }

  const enrollmentCount = await Enrollment.countDocuments({ course: course._id });
  if (enrollmentCount > 0 && req.user.role !== 'admin') {
    throw new ApiError(
      409,
      'This course has active enrollments and cannot be deleted. Contact support to archive it instead.'
    );
  }

  await Lesson.deleteMany({ courseId: course._id });
  if (enrollmentCount > 0) {
    // admin-forced delete cascades — Certificate.course/enrollment are
    // required refs, so any certificates issued for this course must be
    // cleaned up here too, or they're left pointing at a course/enrollment
    // that no longer exists.
    await Certificate.deleteMany({ course: course._id });
    await Enrollment.deleteMany({ course: course._id });
  }
  await course.deleteOne();

  res.status(200).json(new ApiResponse(200, null, 'Course deleted.'));
});

// ── GET /api/v1/courses/instructor/mine ───────────────────────────────────────
/** Instructor's own courses regardless of status (draft/pending/published/rejected). */
const getMyCourses = asyncHandler(async (req, res) => {
  const courses = await Course.find({ instructor: req.user._id }).sort({ createdAt: -1 });
  res.status(200).json(new ApiResponse(200, { courses }));
});

// ── POST /api/v1/courses/:id/reviews ──────────────────────────────────────────
/**
 * Only students who are enrolled AND have completed the course (100%
 * progress, i.e. certificate-eligible) may leave a review — checked against
 * Enrollment, not just course status, so this can't be spoofed by URL.
 *
 * The write itself is two atomic operations, deliberately not a
 * fetch-mutate-`.save()`:
 *   1. `findOneAndUpdate` with `'ratings.user': { $ne }` in the *query* —
 *      the push only happens if this user has no existing rating, so a
 *      double-click / concurrent duplicate submit is rejected by the
 *      database itself rather than a race-prone application-level check
 *      (same idea as Enrollment's unique index, applied to an embedded
 *      array where a real unique index isn't possible).
 *   2. An aggregation-pipeline update that recomputes averageRating/
 *      ratingsCount from the array as it stands in the database at that
 *      moment — never from a value read earlier in this request — so two
 *      concurrent reviews can't stomp each other's contribution to the
 *      average the way a `course.recalculateRatings(); course.save()`
 *      read-modify-write would.
 */
const submitReviewHandler = async (req, res) => {
  const { value, review } = req.body;
  const courseId = req.params.id;

  const course = await Course.findById(courseId).select('_id status');
  if (!course || course.status !== 'published') {
    throw new ApiError(404, 'Course not found or not currently available.');
  }

  const enrollment = await Enrollment.findOne({ student: req.user._id, course: courseId });
  if (!enrollment) {
    throw new ApiError(403, 'You must be enrolled in this course to leave a review.');
  }
  if (!enrollment.certificateEligible) {
    throw new ApiError(403, 'Complete the course before leaving a review.');
  }

  const pushed = await Course.findOneAndUpdate(
    { _id: courseId, 'ratings.user': { $ne: req.user._id } },
    { $push: { ratings: { user: req.user._id, value, review: review || '' } } },
    { new: false }
  );
  if (!pushed) {
    throw new ApiError(409, 'You have already reviewed this course.');
  }

  const updated = await Course.findByIdAndUpdate(
    courseId,
    [
      {
        $set: {
          ratingsCount: { $size: '$ratings' },
          averageRating: { $round: [{ $avg: '$ratings.value' }, 1] },
        },
      },
    ],
    { new: true }
  ).select('averageRating ratingsCount ratings');

  const newRating = updated.ratings[updated.ratings.length - 1];

  res.status(201).json(
    new ApiResponse(
      201,
      {
        rating: { ...newRating.toObject(), user: { _id: req.user._id, firstName: req.user.firstName, lastName: req.user.lastName } },
        averageRating: updated.averageRating,
        ratingsCount: updated.ratingsCount,
      },
      'Review submitted. Thanks for the feedback!'
    )
  );
};

const submitReview = asyncHandler(submitReviewHandler);

module.exports = {
  listCourses,
  getCourseBySlug,
  createCourse,
  updateCourse,
  deleteCourse,
  getMyCourses,
  submitReview,
  // exported only for unit testing the handler logic directly, without
  // needing to simulate Express's asyncHandler/next-callback plumbing
  _submitReview: submitReviewHandler,
};
