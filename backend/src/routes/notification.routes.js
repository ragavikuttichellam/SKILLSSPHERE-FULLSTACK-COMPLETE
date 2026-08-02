const express = require('express');
const Notification = require('../models/Notification');
const ApiResponse = require('../utils/ApiResponse');
const asyncHandler = require('../utils/asyncHandler');
const { verifyJWT, requireEmailVerified } = require('../middleware/auth.middleware');

const router = express.Router();
router.use(verifyJWT, requireEmailVerified);

router.get('/mine', asyncHandler(async (req, res) => {
  const notifications = await Notification.find({ user: req.user._id })
    .sort({ createdAt: -1 }).limit(50);
  res.status(200).json(new ApiResponse(200, { notifications }));
}));

router.patch('/read-all', asyncHandler(async (req, res) => {
  await Notification.updateMany({ user: req.user._id, isRead: false }, { isRead: true });
  res.status(200).json(new ApiResponse(200, null, 'All notifications marked as read.'));
}));

module.exports = router;
