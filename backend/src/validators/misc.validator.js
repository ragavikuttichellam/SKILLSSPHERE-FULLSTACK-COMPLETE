const Joi = require('joi');

const objectId = Joi.string().hex().length(24);

// ── Community ────────────────────────────────────────────────────────────────
const createPostSchema = Joi.object({
  title: Joi.string().trim().min(3).max(200).required(),
  content: Joi.string().trim().min(1).max(5000).required(),
  tags: Joi.array().items(Joi.string().trim().lowercase().max(30)).max(10).default([]),
});

const addReplySchema = Joi.object({
  content: Joi.string().trim().min(1).max(2000).required(),
});

// ── Jobs ─────────────────────────────────────────────────────────────────────
const applyToJobSchema = Joi.object({
  resumeUrl: Joi.string().uri().allow('').default(''),
  coverLetter: Joi.string().trim().max(3000).allow('').default(''),
});

const createJobSchema = Joi.object({
  title: Joi.string().trim().max(150).required(),
  company: Joi.string().trim().max(100).required(),
  companyLogo: Joi.string().uri().allow('').default(''),
  location: Joi.string().trim().required(),
  isRemote: Joi.boolean().default(false),
  type: Joi.string().valid('full-time', 'part-time', 'internship', 'contract', 'freelance').required(),
  description: Joi.string().trim().max(5000).required(),
  requirements: Joi.array().items(Joi.string().trim()).default([]),
  skills: Joi.array().items(Joi.string().trim().lowercase()).default([]),
  salaryMin: Joi.number().min(0).allow(null),
  salaryMax: Joi.number().min(0).allow(null),
  currency: Joi.string().trim().default('INR'),
  applyUrl: Joi.string().uri().allow('').default(''),
  deadline: Joi.date().allow(null),
  // isActive / applicationsCount / postedBy are intentionally NOT accepted
  // here — those are server-controlled, not client-settable.
});

// ── Resume ───────────────────────────────────────────────────────────────────
// Deliberately permissive on nested free-text fields (this is a resume
// builder — users type arbitrary content) but every array is length-capped
// and every field is explicitly typed, so nothing outside this shape
// (including a `user` or `_id` override) can reach the update.
const saveResumeSchema = Joi.object({
  template: Joi.string().valid('modern', 'classic', 'minimal', 'bold').default('modern'),
  personalInfo: Joi.object({
    fullName: Joi.string().trim().max(100).allow(''),
    email: Joi.string().trim().max(100).allow(''),
    phone: Joi.string().trim().max(30).allow(''),
    location: Joi.string().trim().max(100).allow(''),
    linkedin: Joi.string().trim().max(200).allow(''),
    github: Joi.string().trim().max(200).allow(''),
    website: Joi.string().trim().max(200).allow(''),
    summary: Joi.string().trim().max(1000).allow(''),
  }),
  skills: Joi.array().items(Joi.string().trim().max(50)).max(50),
  experience: Joi.array().items(Joi.object({
    company: Joi.string().trim().max(100).allow(''),
    role: Joi.string().trim().max(100).allow(''),
    location: Joi.string().trim().max(100).allow(''),
    startDate: Joi.string().trim().max(30).allow(''),
    endDate: Joi.string().trim().max(30).allow(''),
    current: Joi.boolean(),
    description: Joi.string().trim().max(2000).allow(''),
  })).max(30),
  education: Joi.array().items(Joi.object({
    institution: Joi.string().trim().max(150).allow(''),
    degree: Joi.string().trim().max(150).allow(''),
    field: Joi.string().trim().max(150).allow(''),
    startDate: Joi.string().trim().max(30).allow(''),
    endDate: Joi.string().trim().max(30).allow(''),
    gpa: Joi.string().trim().max(20).allow(''),
  })).max(20),
  projects: Joi.array().items(Joi.object({
    name: Joi.string().trim().max(150).allow(''),
    description: Joi.string().trim().max(1000).allow(''),
    techStack: Joi.array().items(Joi.string().trim().max(50)).max(30),
    url: Joi.string().trim().max(300).allow(''),
    github: Joi.string().trim().max(300).allow(''),
  })).max(30),
  certifications: Joi.array().items(Joi.object({
    name: Joi.string().trim().max(150).allow(''),
    issuer: Joi.string().trim().max(150).allow(''),
    date: Joi.string().trim().max(30).allow(''),
    url: Joi.string().trim().max(300).allow(''),
  })).max(30),
  languages: Joi.array().items(Joi.object({
    language: Joi.string().trim().max(50).allow(''),
    proficiency: Joi.string().trim().max(50).allow(''),
  })).max(20),
}).min(1);

// ── Certificates ─────────────────────────────────────────────────────────────
const issueCertificateSchema = Joi.object({
  courseId: objectId.required(),
});

// ── Admin ────────────────────────────────────────────────────────────────────
const reasonSchema = Joi.object({
  reason: Joi.string().trim().max(500).allow(''),
});

const refundPaymentSchema = Joi.object({
  // Omitted = full refund of whatever remains unrefunded on this payment.
  amount: Joi.number().integer().positive(),
  reason: Joi.string().trim().max(500).allow(''),
});

// ── AI ───────────────────────────────────────────────────────────────────────
// messages/content limits here match the trim performed by
// trimChatHistory in ai.routes.js (last 20 messages, 6000 chars each) —
// that middleware runs first, so a normal request always satisfies these;
// they exist as a defense-in-depth backstop, not the primary control.
const chatSchema = Joi.object({
  messages: Joi.array().items(Joi.object({
    role: Joi.string().valid('user', 'assistant', 'system').required(),
    content: Joi.string().trim().min(1).max(6000).required(),
  })).min(1).max(20).required(),
});

const generateQuizSchema = Joi.object({
  topic: Joi.string().trim().min(1).max(200).required(),
  difficulty: Joi.string().valid('easy', 'medium', 'hard').default('medium'),
  count: Joi.number().integer().min(1).max(20).default(5),
});

const careerRoadmapSchema = Joi.object({
  currentSkills: Joi.string().trim().max(1000).allow(''),
  targetRole: Joi.string().trim().min(1).max(150).required(),
  timeframeMonths: Joi.number().integer().min(1).max(36).default(6),
});

const reviewResumeSchema = Joi.object({
  resumeText: Joi.string().trim().min(1).max(10000).required(),
  targetRole: Joi.string().trim().max(150).allow(''),
});

const interviewQuestionsSchema = Joi.object({
  role: Joi.string().trim().min(1).max(150).required(),
  type: Joi.string().valid('technical', 'behavioral', 'system-design').default('technical'),
  count: Joi.number().integer().min(1).max(20).default(10),
});

module.exports = {
  createPostSchema,
  addReplySchema,
  applyToJobSchema,
  createJobSchema,
  saveResumeSchema,
  issueCertificateSchema,
  reasonSchema,
  refundPaymentSchema,
  chatSchema,
  generateQuizSchema,
  careerRoadmapSchema,
  reviewResumeSchema,
  interviewQuestionsSchema,
};
