const mongoose = require('mongoose');
const { Schema } = mongoose;

const replySchema = new Schema({
  author: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  content: { type: String, required: true, maxlength: 2000 },
  likes: [{ type: Schema.Types.ObjectId, ref: 'User' }],
  isAnswer: { type: Boolean, default: false },
}, { timestamps: true });

const forumPostSchema = new Schema({
  author: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  title: { type: String, required: true, trim: true, maxlength: 200 },
  content: { type: String, required: true, maxlength: 5000 },
  tags: [{ type: String, trim: true, lowercase: true }],
  replies: [replySchema],
  views: { type: Number, default: 0 },
  likes: [{ type: Schema.Types.ObjectId, ref: 'User' }],
  isSolved: { type: Boolean, default: false },
  isPinned: { type: Boolean, default: false },
}, { timestamps: true });

forumPostSchema.index({ title: 'text', content: 'text', tags: 'text' });
forumPostSchema.index({ createdAt: -1 });

const ForumPost = mongoose.model('ForumPost', forumPostSchema);
module.exports = ForumPost;
