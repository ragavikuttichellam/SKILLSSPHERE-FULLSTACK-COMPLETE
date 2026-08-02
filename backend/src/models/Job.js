const mongoose = require('mongoose');
const { Schema } = mongoose;

const jobSchema = new Schema({
  title: { type: String, required: true, trim: true, maxlength: 150 },
  company: { type: String, required: true, trim: true, maxlength: 100 },
  companyLogo: { type: String, default: '' },
  location: { type: String, required: true, trim: true },
  isRemote: { type: Boolean, default: false },
  type: { type: String, enum: ['full-time', 'part-time', 'internship', 'contract', 'freelance'], required: true },
  description: { type: String, required: true, maxlength: 5000 },
  requirements: [{ type: String, trim: true }],
  skills: [{ type: String, trim: true, lowercase: true }],
  salaryMin: { type: Number, default: null },
  salaryMax: { type: Number, default: null },
  currency: { type: String, default: 'INR' },
  applyUrl: { type: String, default: '' },
  postedBy: { type: Schema.Types.ObjectId, ref: 'User', default: null },
  isActive: { type: Boolean, default: true, index: true },
  deadline: { type: Date, default: null },
  applicationsCount: { type: Number, default: 0 },
}, { timestamps: true });

jobSchema.index({ title: 'text', company: 'text', skills: 'text', description: 'text' });
jobSchema.index({ isActive: 1, type: 1, isRemote: 1 });

const Job = mongoose.model('Job', jobSchema);
module.exports = Job;
