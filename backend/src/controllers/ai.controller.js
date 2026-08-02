const OpenAI = require('openai');
const { env } = require('../config/env');
const ApiError = require('../utils/ApiError');
const ApiResponse = require('../utils/ApiResponse');
const asyncHandler = require('../utils/asyncHandler');

function getOpenAI() {
  if (!env.ai.openaiKey) throw new ApiError(503, 'AI service not configured. Set OPENAI_API_KEY in .env');
  return new OpenAI({ apiKey: env.ai.openaiKey });
}

const SYSTEM_PROMPT = `You are SkillSphere AI, an expert learning assistant for a tech education platform.
You help students with:
- Explaining programming concepts clearly with examples
- Generating quizzes and interview questions
- Building career roadmaps
- Reviewing resumes and giving ATS-friendly suggestions
- Coding help, debugging, and code review
- Summarizing lessons and topics
Be concise, practical, and encouraging. Format code blocks with proper markdown.`;

// ── POST /api/v1/ai/chat ─────────────────────────────────────────────────────
const chat = asyncHandler(async (req, res) => {
  const { messages } = req.body;
  if (!Array.isArray(messages) || messages.length === 0) {
    throw new ApiError(400, 'messages array is required');
  }

  const openai = getOpenAI();
  const completion = await openai.chat.completions.create({
    model: 'gpt-3.5-turbo',
    messages: [
      { role: 'system', content: SYSTEM_PROMPT },
      ...messages.slice(-20), // keep last 20 turns to stay within context window
    ],
    max_tokens: 1000,
    temperature: 0.7,
  });

  const reply = completion.choices[0]?.message?.content || 'Sorry, I could not generate a response.';
  res.status(200).json(new ApiResponse(200, { reply }));
});

// ── POST /api/v1/ai/generate-quiz ─────────────────────────────────────────────
const generateQuiz = asyncHandler(async (req, res) => {
  const { topic, difficulty = 'medium', count = 5 } = req.body;
  if (!topic) throw new ApiError(400, 'topic is required');

  const openai = getOpenAI();
  const completion = await openai.chat.completions.create({
    model: 'gpt-3.5-turbo',
    messages: [
      { role: 'system', content: 'You are a quiz generator. Always respond with valid JSON only — no markdown, no backticks.' },
      {
        role: 'user',
        content: `Generate ${count} multiple-choice quiz questions about "${topic}" at ${difficulty} difficulty.
Return a JSON array where each item has: question (string), options (array of 4 strings), correctIndex (0-3), explanation (string).`,
      },
    ],
    max_tokens: 2000,
    temperature: 0.5,
  });

  const raw = completion.choices[0]?.message?.content || '[]';
  let questions;
  try {
    questions = JSON.parse(raw);
  } catch {
    throw new ApiError(500, 'AI returned invalid quiz format. Please try again.');
  }

  res.status(200).json(new ApiResponse(200, { questions }));
});

// ── POST /api/v1/ai/career-roadmap ───────────────────────────────────────────
const generateCareerRoadmap = asyncHandler(async (req, res) => {
  const { currentSkills, targetRole, timeframeMonths = 6 } = req.body;
  if (!targetRole) throw new ApiError(400, 'targetRole is required');

  const openai = getOpenAI();
  const completion = await openai.chat.completions.create({
    model: 'gpt-3.5-turbo',
    messages: [
      { role: 'system', content: 'You are a career advisor for tech professionals.' },
      {
        role: 'user',
        content: `Create a ${timeframeMonths}-month career roadmap for someone wanting to become a ${targetRole}.
Current skills: ${currentSkills || 'beginner'}.
Format as markdown with monthly milestones, key skills to learn, resources, and projects to build.`,
      },
    ],
    max_tokens: 1500,
    temperature: 0.6,
  });

  const roadmap = completion.choices[0]?.message?.content || '';
  res.status(200).json(new ApiResponse(200, { roadmap }));
});

// ── POST /api/v1/ai/review-resume ────────────────────────────────────────────
const reviewResume = asyncHandler(async (req, res) => {
  const { resumeText, targetRole } = req.body;
  if (!resumeText) throw new ApiError(400, 'resumeText is required');

  const openai = getOpenAI();
  const completion = await openai.chat.completions.create({
    model: 'gpt-3.5-turbo',
    messages: [
      { role: 'system', content: 'You are an expert resume reviewer and ATS specialist.' },
      {
        role: 'user',
        content: `Review this resume for a ${targetRole || 'software developer'} position.
Provide: 1) ATS score (0-100) 2) Key strengths 3) Critical improvements 4) Missing keywords 5) Rewritten summary.

Resume:
${resumeText.slice(0, 3000)}`,
      },
    ],
    max_tokens: 1200,
    temperature: 0.5,
  });

  const review = completion.choices[0]?.message?.content || '';
  res.status(200).json(new ApiResponse(200, { review }));
});

// ── POST /api/v1/ai/interview-questions ──────────────────────────────────────
const generateInterviewQuestions = asyncHandler(async (req, res) => {
  const { role, type = 'technical', count = 10 } = req.body;
  if (!role) throw new ApiError(400, 'role is required');

  const openai = getOpenAI();
  const completion = await openai.chat.completions.create({
    model: 'gpt-3.5-turbo',
    messages: [
      { role: 'system', content: 'You are an expert technical interviewer. Respond with valid JSON only.' },
      {
        role: 'user',
        content: `Generate ${count} ${type} interview questions for a ${role} role.
Return JSON array where each item has: question (string), difficulty (easy/medium/hard), hint (string), sampleAnswer (string).`,
      },
    ],
    max_tokens: 2000,
    temperature: 0.6,
  });

  const raw = completion.choices[0]?.message?.content || '[]';
  let questions;
  try {
    questions = JSON.parse(raw);
  } catch {
    throw new ApiError(500, 'AI returned invalid format. Please try again.');
  }

  res.status(200).json(new ApiResponse(200, { questions }));
});

module.exports = { chat, generateQuiz, generateCareerRoadmap, reviewResume, generateInterviewQuestions };
