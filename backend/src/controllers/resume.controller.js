const Resume = require('../models/Resume');
const ApiResponse = require('../utils/ApiResponse');
const asyncHandler = require('../utils/asyncHandler');

const getMyResume = asyncHandler(async (req, res) => {
  const resume = await Resume.findOne({ user: req.user._id });
  res.status(200).json(new ApiResponse(200, { resume: resume || null }));
});

const saveResume = asyncHandler(async (req, res) => {
  // Never trust a client-supplied `user` field here — this is a full
  // document replace (no $set), so spreading req.body after `user` would
  // let a caller overwrite the ownership field of their own resume record
  // to point at an arbitrary id (including another user's), silently
  // "orphaning" or planting content under someone else's account once they
  // later create their own resume. The filter below still only ever
  // matches the caller's own document — but we must also prevent the body
  // from rewriting who that document belongs to.
  // eslint-disable-next-line no-unused-vars
  const { user, _id, ...safeFields } = req.body;
  const resume = await Resume.findOneAndUpdate(
    { user: req.user._id },
    { ...safeFields, user: req.user._id },
    { upsert: true, new: true, runValidators: true }
  );
  res.status(200).json(new ApiResponse(200, { resume }, 'Resume saved.'));
});

module.exports = { getMyResume, saveResume };
