const express = require('express');
const communityController = require('../controllers/community.controller');
const { verifyJWT, requireEmailVerified } = require('../middleware/auth.middleware');
const validate = require('../middleware/validate.middleware');
const { createPostSchema, addReplySchema } = require('../validators/misc.validator');

const router = express.Router();

router.get('/', communityController.listPosts);
router.get('/:id', communityController.getPost);
router.use(verifyJWT, requireEmailVerified);
router.post('/', validate(createPostSchema), communityController.createPost);
router.post('/:id/reply', validate(addReplySchema), communityController.addReply);
router.post('/:id/like', communityController.toggleLike);

module.exports = router;
