const mongoose = require('mongoose');
const { Schema } = mongoose;
const { v4: uuidv4 } = require('uuid');

const certificateSchema = new Schema({
  student: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  course: { type: Schema.Types.ObjectId, ref: 'Course', required: true, index: true },
  enrollment: { type: Schema.Types.ObjectId, ref: 'Enrollment', required: true },
  verificationId: { type: String, unique: true, default: () => uuidv4() },
  issuedAt: { type: Date, default: Date.now },
  studentName: { type: String, required: true },
  courseTitle: { type: String, required: true },
  instructorName: { type: String, default: '' },
}, { timestamps: true });

certificateSchema.index({ student: 1, course: 1 }, { unique: true });

const Certificate = mongoose.model('Certificate', certificateSchema);
module.exports = Certificate;
