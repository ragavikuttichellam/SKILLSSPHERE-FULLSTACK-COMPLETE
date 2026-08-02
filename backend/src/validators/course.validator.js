const Joi = require('joi');
const { CATEGORIES, LEVELS } = require('../models/Course');

const thumbnailSchema = Joi.object({
  url: Joi.string().uri({ scheme: ['http', 'https'] }).allow(''),
  publicId: Joi.string().allow(''),
});

const createCourseSchema = Joi.object({
  title: Joi.string().trim().min(5).max(150).required(),
  description: Joi.string().trim().min(20).max(5000).required(),
  subtitle: Joi.string().trim().max(200).allow(''),
  category: Joi.string().valid(...CATEGORIES).required(),
  level: Joi.string().valid(...LEVELS).default('All Levels'),
  price: Joi.number().min(0).required(),
  discountPrice: Joi.number().min(0).allow(null),
  language: Joi.string().trim().max(40),
  requirements: Joi.array().items(Joi.string().trim().max(200)),
  learningOutcomes: Joi.array().items(Joi.string().trim().max(200)),
  tags: Joi.array().items(Joi.string().trim().max(40)),
  thumbnail: thumbnailSchema,
});

const updateCourseSchema = Joi.object({
  title: Joi.string().trim().min(5).max(150),
  description: Joi.string().trim().min(20).max(5000),
  subtitle: Joi.string().trim().max(200).allow(''),
  category: Joi.string().valid(...CATEGORIES),
  level: Joi.string().valid(...LEVELS),
  price: Joi.number().min(0),
  discountPrice: Joi.number().min(0).allow(null),
  language: Joi.string().trim().max(40),
  requirements: Joi.array().items(Joi.string().trim().max(200)),
  learningOutcomes: Joi.array().items(Joi.string().trim().max(200)),
  tags: Joi.array().items(Joi.string().trim().max(40)),
  status: Joi.string().valid('draft', 'pending_review'), // admin approval is a separate endpoint, not exposed here
  thumbnail: thumbnailSchema,
}).min(1);

const courseQuerySchema = Joi.object({
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(50).default(12),
  search: Joi.string().trim().max(100).allow('').optional(),
  category: Joi.string().valid(...CATEGORIES).allow('').optional(),
  level: Joi.string().valid(...LEVELS).allow('').optional(),
  minPrice: Joi.number().min(0).optional(),
  maxPrice: Joi.number().min(0).optional(),
  sort: Joi.string().valid('newest', 'popular', 'rating', 'price_low', 'price_high').default('newest'),
  instructor: Joi.string().hex().length(24).optional(),
});
const createLessonSchema = Joi.object({
  title: Joi.string().trim().min(2).max(150).required(),
  description: Joi.string().trim().max(2000).allow(''),
  videoUrl: Joi.string().uri().required(),
  videoPublicId: Joi.string().allow(''),
  durationMinutes: Joi.number().min(0).default(0),
  order: Joi.number().integer().min(0).required(),
  isFreePreview: Joi.boolean().default(false),
  resources: Joi.array().items(
    Joi.object({
      title: Joi.string().trim().max(150).required(),
      fileUrl: Joi.string().uri().required(),
      publicId: Joi.string().allow(''),
      fileType: Joi.string().valid('pdf', 'zip', 'doc', 'image', 'other').default('other'),
    })
  ),
});

const updateLessonSchema = Joi.object({
  title: Joi.string().trim().min(2).max(150),
  description: Joi.string().trim().max(2000).allow(''),
  videoUrl: Joi.string().uri(),
  videoPublicId: Joi.string().allow(''),
  durationMinutes: Joi.number().min(0),
  order: Joi.number().integer().min(0),
  isFreePreview: Joi.boolean(),
  resources: Joi.array().items(
    Joi.object({
      title: Joi.string().trim().max(150).required(),
      fileUrl: Joi.string().uri().required(),
      publicId: Joi.string().allow(''),
      fileType: Joi.string().valid('pdf', 'zip', 'doc', 'image', 'other').default('other'),
    })
  ),
}).min(1);

const progressSchema = Joi.object({
  lessonId: Joi.string().hex().length(24).required(),
  completed: Joi.boolean().default(true),
});

const reviewSchema = Joi.object({
  value: Joi.number().integer().min(1).max(5).required(),
  review: Joi.string().trim().max(1000).allow(''),
});

module.exports = {
  createCourseSchema,
  updateCourseSchema,
  courseQuerySchema,
  createLessonSchema,
  updateLessonSchema,
  progressSchema,
  reviewSchema,
};
