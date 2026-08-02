const express = require('express');
const aiController = require('../controllers/ai.controller');
const { verifyJWT, requireEmailVerified } = require('../middleware/auth.middleware');
const validate = require('../middleware/validate.middleware');
const {
  chatSchema,
  generateQuizSchema,
  careerRoadmapSchema,
  reviewResumeSchema,
  interviewQuestionsSchema,
} = require('../validators/misc.validator');

const router = express.Router();
router.use(verifyJWT, requireEmailVerified);

// The frontend keeps the full conversation in UI state so the user can
// scroll back through it, but only needs to send a recent window to the
// model for context. Rather than hard-rejecting a long-but-legitimate
// conversation (the previous behavior once it crossed a fixed message-count
// cap), we trim server-side to the same window the controller actually
// forwards to OpenAI (last 20 messages) and cap any single message's length
// BEFORE validation runs — so a real conversation is silently kept usable
// instead of erroring out, while an attacker still can't smuggle an
// unbounded payload through (trimming happens unconditionally, before the
// Joi schema even sees the body).
const MAX_CHAT_MESSAGES = 20;
const MAX_MESSAGE_CHARS = 6000;

function trimChatHistory(req, res, next) {
  if (Array.isArray(req.body?.messages)) {
    req.body.messages = req.body.messages
      .slice(-MAX_CHAT_MESSAGES)
      .map((m) => (m && typeof m.content === 'string' && m.content.length > MAX_MESSAGE_CHARS
        ? { ...m, content: m.content.slice(-MAX_MESSAGE_CHARS) }
        : m));
  }
  next();
}

router.post('/chat', trimChatHistory, validate(chatSchema), aiController.chat);
router.post('/generate-quiz', validate(generateQuizSchema), aiController.generateQuiz);
router.post('/career-roadmap', validate(careerRoadmapSchema), aiController.generateCareerRoadmap);
router.post('/review-resume', validate(reviewResumeSchema), aiController.reviewResume);
router.post('/interview-questions', validate(interviewQuestionsSchema), aiController.generateInterviewQuestions);

module.exports = router;
