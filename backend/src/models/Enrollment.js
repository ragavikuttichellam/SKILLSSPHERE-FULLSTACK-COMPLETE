const mongoose = require('mongoose');
const { Schema } = mongoose;

const completedLessonSchema = new Schema(
  {
    lesson: { type: Schema.Types.ObjectId, ref: 'Lesson', required: true },
    completedAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const enrollmentSchema = new Schema(
  {
    student: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    course: { type: Schema.Types.ObjectId, ref: 'Course', required: true, index: true },

    completedLessons: [completedLessonSchema],

    // Denormalized percentage (0-100), recalculated whenever completedLessons changes —
    // kept here so dashboard/course-card reads don't need to recompute against the
    // course's current lesson count on every request.
    progress: { type: Number, default: 0, min: 0, max: 100 },

    lastWatchedLesson: { type: Schema.Types.ObjectId, ref: 'Lesson', default: null },
    lastWatchedAt: { type: Date, default: null },

    certificateEligible: { type: Boolean, default: false },
    certificateIssuedAt: { type: Date, default: null },

    enrolledAt: { type: Date, default: Date.now },

    // How the enrollment was created — distinguishes free enrollments from
    // paid ones; the Billing module will set 'paid' after a verified Razorpay payment.
    source: { type: String, enum: ['free', 'paid'], default: 'free' },
  },
  { timestamps: true }
);

// A student can only enroll in a given course once.
enrollmentSchema.index({ student: 1, course: 1 }, { unique: true });

/** Recomputes progress % and certificate eligibility against the course's total lesson count. */
enrollmentSchema.methods.recalculateProgress = function (totalLessonCount) {
  if (!totalLessonCount || totalLessonCount === 0) {
    this.progress = 0;
    this.certificateEligible = false;
    return;
  }
  const completedCount = this.completedLessons.length;
  this.progress = Math.min(100, Math.round((completedCount / totalLessonCount) * 100));
  this.certificateEligible = this.progress === 100;
};

const Enrollment = mongoose.model('Enrollment', enrollmentSchema);

module.exports = Enrollment;
