const AssessmentAttempt = require('../models/AssessmentAttempt');
const Question = require('../models/Question');
const StudentProfile = require('../models/StudentProfile');
const ActiveSession = require('../models/ActiveSession');
const {
  generateAssessmentQuestions,
  adaptiveAssessmentConfig,
} = require('../services/questionService');
const { scoreAttemptV2 } = require('../utils/engine');

/** Strip sensitive fields before sending to client */
function safeQuestion(q) {
  const { _correctAnswer, explanation, ...safe } = q;
  return safe;
}

/** GET /api/assessment/start */
exports.startAssessment = async (req, res, next) => {
  try {
    const profile = await StudentProfile.findOne({ user: req.user._id });
    const skills  = profile?.skills || [];

    if (!skills.length) {
      return res.status(400).json({ message: 'Add at least one skill to your profile first.' });
    }

    // Determine type: first attempt = baseline, subsequent = retake
    const prevCount = await AssessmentAttempt.countDocuments({
      user: req.user._id,
      type: { $in: ['baseline', 'retake', 'final'] },
    });
    const type = prevCount === 0 ? 'baseline' : 'retake';

    // Get previous performance for adaptive difficulty
    const lastAttempt = await AssessmentAttempt.findOne({
      user: req.user._id,
      type: { $in: ['baseline', 'retake', 'final'] },
    }).sort({ createdAt: -1 });

    const prevPerf = lastAttempt?.difficulty
      ? {
          easy:   lastAttempt.difficulty.easy   ?? lastAttempt.difficulty.basic,
          medium: lastAttempt.difficulty.medium ?? lastAttempt.difficulty.intermediate,
          hard:   lastAttempt.difficulty.hard   ?? lastAttempt.difficulty.advanced,
        }
      : null;

    const config = adaptiveAssessmentConfig(prevPerf);
    const questions = await generateAssessmentQuestions({
      userId:          req.user._id,
      skills,
      role:            profile?.role || 'fullstack',
      type,
      prevPerformance: prevPerf,
      config,
    });

    if (!questions.length) {
      return res.status(500).json({ message: 'Could not generate questions. Please try again.' });
    }

    // Store full questions (with answers) in MongoDB so sessions survive restarts.
    await ActiveSession.findOneAndUpdate(
      { user: req.user._id, sessionType: 'assessment', weekNumber: null },
      {
        assessmentType: type,
        questions,
        expiresAt: new Date(Date.now() + 60 * 60 * 1000),
      },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );

    res.json({
      total:    questions.length,
      type,
      question: safeQuestion(questions[0]),
      index:    0,
    });
  } catch (err) {
    next(err);
  }
};

/** POST /api/assessment/question — get question by index */
exports.getQuestion = async (req, res, next) => {
  try {
    const { index } = req.body;
    const session = await ActiveSession.findOne({
      user: req.user._id,
      sessionType: 'assessment',
      weekNumber: null,
      expiresAt: { $gt: new Date() },
    });

    if (!session) {
      return res.status(400).json({ message: 'No active assessment session. Call /start first.' });
    }

    const questions = session.questions;
    if (index < 0 || index >= questions.length) {
      return res.status(400).json({ message: 'Invalid question index.' });
    }

    res.json({
      question: safeQuestion(questions[index]),
      index,
      total:    questions.length,
      done:     false,
    });
  } catch (err) {
    next(err);
  }
};

/** POST /api/assessment/next — kept for backward compat, now just returns next question */
exports.nextQuestion = async (req, res, next) => {
  try {
    const { index } = req.body;
    const session = await ActiveSession.findOne({
      user: req.user._id,
      sessionType: 'assessment',
      weekNumber: null,
      expiresAt: { $gt: new Date() },
    });

    if (!session) return res.json({ done: true });

    const questions = session.questions;
    const nextIndex = (index !== undefined ? index : 0) + 1;

    if (nextIndex >= questions.length) return res.json({ done: true });

    res.json({
      question: safeQuestion(questions[nextIndex]),
      index:    nextIndex,
      total:    questions.length,
      done:     false,
    });
  } catch (err) {
    next(err);
  }
};

/** POST /api/assessment/submit */
exports.submitAssessment = async (req, res, next) => {
  try {
    const { answers, timeTaken } = req.body;
    const session = await ActiveSession.findOne({
      user: req.user._id,
      sessionType: 'assessment',
      weekNumber: null,
      expiresAt: { $gt: new Date() },
    });

    if (!session) {
      return res.status(400).json({ message: 'No active assessment session.' });
    }

    const questions = session.questions;
    const type = session.assessmentType;

    // Score entirely on backend using stored correct answers
    const fullQuestions = questions.map((q) => ({
      _id:          q._id,
      skill:        q.skill,
      topic:        q.topic,
      difficulty:   q.difficulty,
      correctAnswer: q._correctAnswer,
      explanation:  q.explanation,
      bankId:       q.bankId || '',
    }));

    const result = scoreAttemptV2(fullQuestions, answers || {});

    const prevCount = await AssessmentAttempt.countDocuments({
      user: req.user._id,
      type: { $in: ['baseline', 'retake', 'final'] },
    });

    const attempt = await AssessmentAttempt.create({
      user:          req.user._id,
      attemptNumber: prevCount + 1,
      type,
      overall:       result.overall,
      correct:       result.correct,
      incorrect:     result.incorrect,
      questions:     result.questions,
      timeTaken:     timeTaken || 0,
      skills:        result.skills,
      difficulty:    result.difficulty,
      topics:        result.topics,
      answers:       result.answers,
      servedIds:     questions.map((q) => q._id),
    });

    await ActiveSession.deleteOne({ _id: session._id });

    res.json({ attempt });
  } catch (err) {
    next(err);
  }
};

/** GET /api/assessment/history */
exports.getHistory = async (req, res, next) => {
  try {
    const attempts = await AssessmentAttempt.find({
      user: req.user._id,
      type: { $in: ['baseline', 'retake', 'final'] },
    }).sort({ createdAt: 1 });
    res.json({ attempts });
  } catch (err) {
    next(err);
  }
};

/** GET /api/assessment/latest */
exports.getLatest = async (req, res, next) => {
  try {
    const attempt = await AssessmentAttempt.findOne({
      user: req.user._id,
      type: { $in: ['baseline', 'retake', 'final'] },
    }).sort({ createdAt: -1 });
    res.json({ attempt });
  } catch (err) {
    next(err);
  }
};
