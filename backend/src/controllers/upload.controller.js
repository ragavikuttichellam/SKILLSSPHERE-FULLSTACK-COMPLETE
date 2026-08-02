const { uploadToCloudinary, deleteFromCloudinary } = require('../config/cloudinary');
const ApiError = require('../utils/ApiError');
const ApiResponse = require('../utils/ApiResponse');
const asyncHandler = require('../utils/asyncHandler');
const logger = require('../utils/logger');

// ── POST /api/v1/uploads/avatar ───────────────────────────────────────────────
/**
 * Uploads the current user's avatar and updates their profile in the same
 * request — there's no separate "attach" step for avatars the way there is
 * for course thumbnails, since the target (the current user) is unambiguous.
 */
const uploadAvatar = asyncHandler(async (req, res) => {
  if (!req.file) {
    throw new ApiError(400, 'No file uploaded. Expected a multipart field named "avatar".');
  }

  const oldPublicId = req.user.avatar?.publicId;

  const { url, publicId } = await uploadToCloudinary(req.file.buffer, 'skillsphere/avatars', 'image');

  req.user.avatar = { url, publicId };
  await req.user.save({ validateBeforeSave: false });

  // Best-effort cleanup of the previous avatar — a failure here shouldn't
  // fail the request; the user's new avatar is already saved successfully.
  if (oldPublicId) {
    deleteFromCloudinary(oldPublicId, 'image').catch((err) =>
      logger.error(`Failed to delete old avatar ${oldPublicId}: ${err.message}`)
    );
  }

  res.status(200).json(new ApiResponse(200, { avatar: req.user.avatar }, 'Avatar updated.'));
});

// ── POST /api/v1/uploads/image ────────────────────────────────────────────────
/**
 * Generic authenticated image upload — used for course thumbnails (and any
 * future image field). Returns { url, publicId } only; it does NOT write to
 * any resource itself. The client attaches the result via the resource's own
 * existing endpoint (e.g. POST/PATCH /courses with `thumbnail: {url, publicId}`
 * in the body), which already owns that resource's validation and ownership
 * checks — keeping this upload endpoint stateless and reusable rather than
 * duplicating per-resource logic here.
 */
const uploadImage = asyncHandler(async (req, res) => {
  if (!req.file) {
    throw new ApiError(400, 'No file uploaded. Expected a multipart field named "image".');
  }

  const folder = req.body.folder === 'course-thumbnail' ? 'skillsphere/course-thumbnails' : 'skillsphere/images';
  const { url, publicId } = await uploadToCloudinary(req.file.buffer, folder, 'image');

  res.status(201).json(new ApiResponse(201, { url, publicId }, 'Image uploaded.'));
});

module.exports = { uploadAvatar, uploadImage };
