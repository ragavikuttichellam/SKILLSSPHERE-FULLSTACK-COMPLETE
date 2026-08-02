const Certificate = require('../models/Certificate');
const Enrollment = require('../models/Enrollment');
const { Course } = require('../models/Course');
const ApiError = require('../utils/ApiError');
const ApiResponse = require('../utils/ApiResponse');
const asyncHandler = require('../utils/asyncHandler');

const issueCertificate = asyncHandler(async (req, res) => {
  const { courseId } = req.body;
  const enrollment = await Enrollment.findOne({ student: req.user._id, course: courseId });
  if (!enrollment || !enrollment.certificateEligible) {
    throw new ApiError(400, 'You must complete 100% of the course to get a certificate.');
  }
  const existing = await Certificate.findOne({ student: req.user._id, course: courseId });
  if (existing) return res.status(200).json(new ApiResponse(200, { certificate: existing }, 'Certificate already issued.'));

  const course = await Course.findById(courseId).populate('instructor', 'firstName lastName');
  const cert = await Certificate.create({
    student: req.user._id,
    course: courseId,
    enrollment: enrollment._id,
    studentName: `${req.user.firstName} ${req.user.lastName}`,
    courseTitle: course.title,
    instructorName: course.instructor ? `${course.instructor.firstName} ${course.instructor.lastName}` : '',
  });

  enrollment.certificateIssuedAt = new Date();
  await enrollment.save();

  res.status(201).json(new ApiResponse(201, { certificate: cert }, 'Certificate issued!'));
});

const getMyCertificates = asyncHandler(async (req, res) => {
  const certs = await Certificate.find({ student: req.user._id })
    .populate('course', 'title category thumbnail')
    .sort({ issuedAt: -1 });
  res.status(200).json(new ApiResponse(200, { certificates: certs }));
});

const verifyCertificate = asyncHandler(async (req, res) => {
  const cert = await Certificate.findOne({ verificationId: req.params.verificationId })
    .populate('course', 'title category')
    .populate('student', 'firstName lastName');
  if (!cert) throw new ApiError(404, 'Certificate not found or invalid.');
  res.status(200).json(new ApiResponse(200, { certificate: cert, valid: true }));
});

module.exports = { issueCertificate, getMyCertificates, verifyCertificate };
