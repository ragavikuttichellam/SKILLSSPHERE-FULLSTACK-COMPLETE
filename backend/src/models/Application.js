const mongoose = require('mongoose');
const { Schema } = mongoose;

const applicationSchema = new Schema({
  student: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  job: { type: Schema.Types.ObjectId, ref: 'Job', required: true, index: true },
  resumeUrl: { type: String, default: '' },
  coverLetter: { type: String, maxlength: 2000, default: '' },
  status: {
    type: String,
    enum: ['applied', 'in_review', 'interview', 'offered', 'rejected'],
    default: 'applied',
    index: true,
  },
  appliedAt: { type: Date, default: Date.now },
}, { timestamps: true });

applicationSchema.index({ student: 1, job: 1 }, { unique: true });

const Application = mongoose.model('Application', applicationSchema);
module.exports = Application;
