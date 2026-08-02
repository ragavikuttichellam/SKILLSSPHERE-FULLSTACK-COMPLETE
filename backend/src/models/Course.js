const mongoose = require('mongoose');
const { Schema } = mongoose;

const CATEGORIES = [
  'Web Development',
  'Data Science',
  'Design',
  'Mobile Development',
  'DevOps',
  'Cybersecurity',
  'Cloud Computing',
  'AI & Machine Learning',
  'Business',
];

const LEVELS = ['Beginner', 'Intermediate', 'Advanced', 'All Levels'];

const ratingSchema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    value: { type: Number, min: 1, max: 5, required: true },
    review: { type: String, maxlength: 1000, default: '' },
  },
  { timestamps: true }
);

const courseSchema = new Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 150 },

    // URL-safe identifier derived from title; unique so /courses/:slug is stable
    // even if the title later changes (slug stays fixed once set).
    slug: { type: String, required: true, unique: true, lowercase: true, index: true },

    description: { type: String, required: true, maxlength: 5000 },
    subtitle: { type: String, maxlength: 200, default: '' },

    thumbnail: {
      url: { type: String, default: '' },
      publicId: { type: String, default: '' }, // Cloudinary asset id, used to delete old thumbnail on replace
    },

    category: { type: String, enum: CATEGORIES, required: true, index: true },
    level: { type: String, enum: LEVELS, default: 'All Levels', index: true },

    price: { type: Number, required: true, min: 0, default: 0 },
    discountPrice: { type: Number, min: 0, default: null },

    instructor: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },

    lessons: [{ type: Schema.Types.ObjectId, ref: 'Lesson' }],

    // Denormalized total — kept in sync whenever lessons are added/removed/reordered,
    // so the course card can show "X hours" without summing every lesson on every read.
    duration: { type: Number, default: 0 }, // total minutes across all lessons

    language: { type: String, default: 'English' },
    requirements: [{ type: String, trim: true }], // "What you need before starting"
    learningOutcomes: [{ type: String, trim: true }], // "What you'll learn"
    tags: [{ type: String, trim: true, lowercase: true }],

    ratings: [ratingSchema],
    averageRating: { type: Number, default: 0, min: 0, max: 5 },
    ratingsCount: { type: Number, default: 0 },

    enrolledCount: { type: Number, default: 0 },

    status: {
      type: String,
      enum: ['draft', 'pending_review', 'published', 'rejected'],
      default: 'draft',
      index: true,
    },
    rejectionReason: { type: String, default: '' },

    isFeatured: { type: Boolean, default: false },
  },
  { timestamps: true }
);

// ── Indexes ──────────────────────────────────────────────────────────────
courseSchema.index({ title: 'text', description: 'text', tags: 'text' });
courseSchema.index({ status: 1, category: 1, level: 1 });
courseSchema.index({ status: 1, isFeatured: 1 });

// ── Hooks ────────────────────────────────────────────────────────────────
courseSchema.pre('validate', function (next) {
  if (this.isNew && !this.slug && this.title) {
    const base = this.title
      .toLowerCase()
      .trim()
      .replace(/[^\w\s-]/g, '')
      .replace(/\s+/g, '-');
    // Append a short random suffix so two courses with the same title never collide.
    this.slug = `${base}-${Math.random().toString(36).slice(2, 8)}`;
  }
  next();
});

// ── Methods ──────────────────────────────────────────────────────────────
/** Recalculates averageRating/ratingsCount from the embedded ratings array. */
courseSchema.methods.recalculateRatings = function () {
  if (this.ratings.length === 0) {
    this.averageRating = 0;
    this.ratingsCount = 0;
    return;
  }
  const sum = this.ratings.reduce((acc, r) => acc + r.value, 0);
  this.averageRating = Math.round((sum / this.ratings.length) * 10) / 10;
  this.ratingsCount = this.ratings.length;
};

/** Effective price after discount, never below 0. */
courseSchema.methods.effectivePrice = function () {
  if (this.discountPrice != null && this.discountPrice < this.price) {
    return this.discountPrice;
  }
  return this.price;
};

const Course = mongoose.model('Course', courseSchema);

module.exports = { Course, CATEGORIES, LEVELS };
