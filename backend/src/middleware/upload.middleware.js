const multer = require('multer');

// Memory storage — files are held in a buffer just long enough to stream to
// Cloudinary (config/cloudinary.js's uploadToCloudinary), never written to
// local disk. Appropriate for a small-file (image) use case; not intended
// for large video uploads.
const ALLOWED_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5MB

const storage = multer.memoryStorage();

function fileFilter(req, file, cb) {
  if (!ALLOWED_MIME_TYPES.includes(file.mimetype)) {
    const err = new Error(`Unsupported file type "${file.mimetype}". Allowed: JPEG, PNG, WEBP.`);
    err.statusCode = 400; // picked up by error.middleware.js's generic `error.statusCode || 500`
    return cb(err);
  }
  cb(null, true);
}

const uploadImage = multer({
  storage,
  fileFilter,
  limits: { fileSize: MAX_FILE_SIZE_BYTES, files: 1 },
});

module.exports = { uploadImage, MAX_FILE_SIZE_BYTES, ALLOWED_MIME_TYPES };
