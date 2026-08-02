const mongoose = require('mongoose');
const { Schema } = mongoose;

const resourceSchema = new Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 150 },
    fileUrl: { type: String, required: true },
    publicId: { type: String, default: '' }, // Cloudinary asset id for deletion
    fileType: { type: String, enum: ['pdf', 'zip', 'doc', 'image', 'other'], default: 'other' },
  },
  { _id: false }
);

const lessonSchema = new Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 150 },
    description: { type: String, maxlength: 2000, default: '' },

    videoUrl: { type: String, required: true },
    videoPublicId: { type: String, default: '' }, // Cloudinary asset id for deletion/replacement
    durationMinutes: { type: Number, default: 0, min: 0 },

    // Determines lesson sequence within a course — the frontend sidebar and
    // the "next lesson" logic both sort strictly on this field.
    order: { type: Number, required: true, min: 0 },

    resources: [resourceSchema],

    isFreePreview: { type: Boolean, default: false }, // lets non-enrolled visitors preview a few lessons

    courseId: { type: Schema.Types.ObjectId, ref: 'Course', required: true, index: true },
  },
  { timestamps: true }
);

lessonSchema.index({ courseId: 1, order: 1 }, { unique: true });

const Lesson = mongoose.model('Lesson', lessonSchema);

module.exports = Lesson;
