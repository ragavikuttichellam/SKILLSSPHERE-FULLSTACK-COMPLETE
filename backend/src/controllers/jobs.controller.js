const Job = require('../models/Job');
const Application = require('../models/Application');
const ApiError = require('../utils/ApiError');
const ApiResponse = require('../utils/ApiResponse');
const asyncHandler = require('../utils/asyncHandler');

const listJobs = asyncHandler(async (req, res) => {
  const { page = 1, limit = 12, search, type, isRemote, skills } = req.query;
  const filter = { isActive: true };
  if (search) filter.$text = { $search: search };
  if (type) filter.type = type;
  if (isRemote === 'true') filter.isRemote = true;
  if (skills) filter.skills = { $in: skills.split(',').map(s => s.trim().toLowerCase()) };

  const skip = (Number(page) - 1) * Number(limit);
  const [jobs, total] = await Promise.all([
    Job.find(filter).sort({ createdAt: -1 }).skip(skip).limit(Number(limit)),
    Job.countDocuments(filter),
  ]);
  res.status(200).json(new ApiResponse(200, { jobs, pagination: { page: Number(page), total, totalPages: Math.ceil(total / Number(limit)) } }));
});

const getJob = asyncHandler(async (req, res) => {
  const job = await Job.findById(req.params.id);
  if (!job || !job.isActive) throw new ApiError(404, 'Job not found.');
  let hasApplied = false;
  if (req.user) {
    const app = await Application.findOne({ student: req.user._id, job: job._id });
    hasApplied = !!app;
  }
  res.status(200).json(new ApiResponse(200, { job, hasApplied }));
});

const applyToJob = asyncHandler(async (req, res) => {
  const job = await Job.findById(req.params.id);
  if (!job || !job.isActive) throw new ApiError(404, 'Job not found.');
  const existing = await Application.findOne({ student: req.user._id, job: job._id });
  if (existing) throw new ApiError(409, 'You have already applied for this job.');

  const application = await Application.create({
    student: req.user._id,
    job: job._id,
    resumeUrl: req.body.resumeUrl || '',
    coverLetter: req.body.coverLetter || '',
  });
  await Job.findByIdAndUpdate(job._id, { $inc: { applicationsCount: 1 } });
  res.status(201).json(new ApiResponse(201, { application }, 'Application submitted!'));
});

const getMyApplications = asyncHandler(async (req, res) => {
  const applications = await Application.find({ student: req.user._id })
    .populate('job', 'title company location type salaryMin salaryMax')
    .sort({ appliedAt: -1 });
  res.status(200).json(new ApiResponse(200, { applications }));
});

const createJob = asyncHandler(async (req, res) => {
  const job = await Job.create({ ...req.body, postedBy: req.user._id });
  res.status(201).json(new ApiResponse(201, { job }, 'Job posted.'));
});

module.exports = { listJobs, getJob, applyToJob, getMyApplications, createJob };
