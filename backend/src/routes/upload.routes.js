const express = require('express');
const uploadController = require('../controllers/upload.controller');
const { verifyJWT, requireEmailVerified } = require('../middleware/auth.middleware');
const { uploadImage: multerImage } = require('../middleware/upload.middleware');

const router = express.Router();
router.use(verifyJWT, requireEmailVerified);

router.post('/avatar', multerImage.single('avatar'), uploadController.uploadAvatar);
router.post('/image', multerImage.single('image'), uploadController.uploadImage);

module.exports = router;
