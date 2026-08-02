const ForumPost = require('../models/ForumPost');
const ApiError = require('../utils/ApiError');
const ApiResponse = require('../utils/ApiResponse');
const asyncHandler = require('../utils/asyncHandler');

const listPosts = asyncHandler(async (req, res) => {
  const { page = 1, limit = 20, search, tag } = req.query;
  const filter = {};
  if (search) filter.$text = { $search: search };
  if (tag) filter.tags = tag;
  const skip = (Number(page) - 1) * Number(limit);
  const [posts, total] = await Promise.all([
    ForumPost.find(filter)
      .populate('author', 'firstName lastName avatar')
      .select('-replies')
      .sort({ isPinned: -1, createdAt: -1 })
      .skip(skip).limit(Number(limit)),
    ForumPost.countDocuments(filter),
  ]);
  res.status(200).json(new ApiResponse(200, { posts, pagination: { page: Number(page), total, totalPages: Math.ceil(total / Number(limit)) } }));
});

const getPost = asyncHandler(async (req, res) => {
  const post = await ForumPost.findByIdAndUpdate(
    req.params.id,
    { $inc: { views: 1 } },
    { new: true }
  ).populate('author', 'firstName lastName avatar')
   .populate('replies.author', 'firstName lastName avatar');
  if (!post) throw new ApiError(404, 'Post not found.');
  res.status(200).json(new ApiResponse(200, { post }));
});

const createPost = asyncHandler(async (req, res) => {
  const { title, content, tags } = req.body;
  const post = await ForumPost.create({ author: req.user._id, title, content, tags });
  res.status(201).json(new ApiResponse(201, { post }, 'Post created.'));
});

const addReply = asyncHandler(async (req, res) => {
  const { content } = req.body;
  const post = await ForumPost.findById(req.params.id);
  if (!post) throw new ApiError(404, 'Post not found.');
  post.replies.push({ author: req.user._id, content });
  await post.save();
  res.status(201).json(new ApiResponse(201, { replies: post.replies }, 'Reply added.'));
});

const toggleLike = asyncHandler(async (req, res) => {
  const post = await ForumPost.findById(req.params.id);
  if (!post) throw new ApiError(404, 'Post not found.');
  const idx = post.likes.indexOf(req.user._id);
  if (idx === -1) post.likes.push(req.user._id);
  else post.likes.splice(idx, 1);
  await post.save();
  res.status(200).json(new ApiResponse(200, { likes: post.likes.length }));
});

module.exports = { listPosts, getPost, createPost, addReply, toggleLike };
