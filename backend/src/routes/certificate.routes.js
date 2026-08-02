const express = require('express');
const certController = require('../controllers/certificate.controller');
const { verifyJWT, requireEmailVerified } = require('../middleware/auth.middleware');
const validate = require('../middleware/validate.middleware');
const { issueCertificateSchema } = require('../validators/misc.validator');

const router = express.Router();

router.get('/verify/:verificationId', certController.verifyCertificate); // public
router.use(verifyJWT, requireEmailVerified);
router.post('/issue', validate(issueCertificateSchema), certController.issueCertificate);
router.get('/mine', certController.getMyCertificates);

module.exports = router;
