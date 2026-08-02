const express = require('express');
const jobsController = require('../controllers/jobs.controller');
const { verifyJWT, requireEmailVerified, requireRole, attachUserIfPresent } = require('../middleware/auth.middleware');
const validate = require('../middleware/validate.middleware');
const { applyToJobSchema, createJobSchema } = require('../validators/misc.validator');

const router = express.Router();

router.get('/', jobsController.listJobs);
router.get('/my-applications', verifyJWT, requireEmailVerified, jobsController.getMyApplications);
router.get('/:id', attachUserIfPresent, jobsController.getJob);
router.post('/:id/apply', verifyJWT, requireEmailVerified, requireRole('student'), validate(applyToJobSchema), jobsController.applyToJob);
router.post('/', verifyJWT, requireEmailVerified, requireRole('admin'), validate(createJobSchema), jobsController.createJob);

module.exports = router;
