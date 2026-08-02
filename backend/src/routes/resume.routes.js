const express = require('express');
const resumeController = require('../controllers/resume.controller');
const { verifyJWT, requireEmailVerified } = require('../middleware/auth.middleware');
const validate = require('../middleware/validate.middleware');
const { saveResumeSchema } = require('../validators/misc.validator');

const router = express.Router();
router.use(verifyJWT, requireEmailVerified);
router.get('/', resumeController.getMyResume);
router.put('/', validate(saveResumeSchema), resumeController.saveResume);

module.exports = router;
