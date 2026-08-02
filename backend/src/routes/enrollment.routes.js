const express = require('express');
const enrollmentController = require('../controllers/enrollment.controller');
const { verifyJWT, requireEmailVerified, requireRole } = require('../middleware/auth.middleware');

const router = express.Router();

router.use(verifyJWT, requireEmailVerified, requireRole('student'));

router.get('/mine', enrollmentController.getMyEnrollments);

module.exports = router;
