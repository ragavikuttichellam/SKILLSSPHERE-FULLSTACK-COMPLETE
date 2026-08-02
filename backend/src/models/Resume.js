const mongoose = require('mongoose');
const { Schema } = mongoose;

const resumeSchema = new Schema({
  user: { type: Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
  template: { type: String, enum: ['modern', 'classic', 'minimal', 'bold'], default: 'modern' },
  personalInfo: {
    fullName: { type: String, default: '' },
    email: { type: String, default: '' },
    phone: { type: String, default: '' },
    location: { type: String, default: '' },
    linkedin: { type: String, default: '' },
    github: { type: String, default: '' },
    website: { type: String, default: '' },
    summary: { type: String, default: '' },
  },
  skills: [{ type: String, trim: true }],
  experience: [{
    company: String, role: String, location: String,
    startDate: String, endDate: String, current: Boolean,
    description: String,
  }],
  education: [{
    institution: String, degree: String, field: String,
    startDate: String, endDate: String, gpa: String,
  }],
  projects: [{
    name: String, description: String,
    techStack: [String], url: String, github: String,
  }],
  certifications: [{
    name: String, issuer: String, date: String, url: String,
  }],
  languages: [{ language: String, proficiency: String }],
}, { timestamps: true });

const Resume = mongoose.model('Resume', resumeSchema);
module.exports = Resume;
