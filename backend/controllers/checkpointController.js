const AssessmentAttempt = require('../models/AssessmentAttempt');
const LearningRoadmap = require('../models/LearningRoadmap');
const ActiveSession = require('../models/ActiveSession');
const { generateAssessmentQuestions } = require('../services/questionService');
const { scoreAttemptV2 } = require('../utils/engine');

const CHECKPOINT_CONFIG = { easy: 4, medium: 4, hard: 2, passingScore: 70 };

function safeQuestion(q) {
  const { _correctAnswer, explanation, ...safe } = q;
  return safe;
}

/** GET /api/roadmap/:week/checkpoint/status */
exports.getCheckpointStatus = async (req, res, next) => {
  try {
    const week = parseInt(req.params.week, 10);
    const roadmap = await LearningRoadmap.findOne({ user: req.user._id });
    if (!roadmap) return res.status(404).json({ message: 'No roadmap found.' });

    const weekData = roadmap.weeks.find((w) => w.week === week);
    if (!weekData) return res.status(404).json({ message: 'Week not found.' });

    const attempts = await AssessmentAttempt.find({
      user:       req.user._id,
      type:       'checkpoint',
      weekNumber: week,
    }).sort({ createdAt: -1 }).lean();

    res.json({
      week,
      unlocked:           weekData.unlocked,
      checkpointUnlocked: weekData.checkpointUnlocked,
      checkpointPassed:   weekData.checkpointPassed,
      attemptCount:       attempts.length,
      lastAttempt:        attempts[0] || null,
      passingScore:       CHECKPOINT_CONFIG.passingScore,
    });
  } catch (err) {
    next(err);
  }
};

/** POST /api/roadmap/:week/checkpoint/start */
exports.startCheckpoint = async (req, res, next) => {
  try {
    const week = parseInt(req.params.week, 10);
    const roadmap = await LearningRoadmap.findOne({ user: req.user._id });
    if (!roadmap) return res.status(404).json({ message: 'No roadmap found.' });

    const weekData = roadmap.weeks.find((w) => w.week === week);
    if (!weekData) return res.status(404).json({ message: 'Week not found.' });
    if (!weekData.checkpointUnlocked) {
      return res.status(403).json({ message: 'Complete the required tasks first to unlock this checkpoint.' });
    }

    // Collect topics from this week's tasks
    const topics = [...new Set(weekData.tasks.flatMap((t) => t.topics))];
    const skills = [...new Set(weekData.tasks.map((t) => t.skill).filter((s) => s !== 'practice'))];

    if (!skills.length) {
      return res.status(400).json({ message: 'No assessable skills found for this week.' });
    }

    const questions = await generateAssessmentQuestions({
      userId:     req.user._id,
      skills,
      role:       roadmap.roleId || 'fullstack',
      type:       'checkpoint',
      weekNumber: week,
      topics,
      config:     { easy: CHECKPOINT_CONFIG.easy, medium: CHECKPOINT_CONFIG.medium, hard: CHECKPOINT_CONFIG.hard },
    });

    if (!questions.length) {
      return res.status(500).json({ message: 'Could not generate checkpoint questions.' });
    }

    await ActiveSession.findOneAndUpdate(
      { user: req.user._id, sessionType: 'checkpoint', weekNumber: week },
      {
        assessmentType: 'checkpoint',
        weekNumber: week,
        questions,
        expiresAt: new Date(Date.now() + 60 * 60 * 1000),
      },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );

    res.json({
      total:    questions.length,
      week,
      topics,
      skills,
      question: safeQuestion(questions[0]),
      index:    0,
    });
  } catch (err) {
    next(err);
  }
};

/** POST /api/roadmap/:week/checkpoint/question — get question by index */
exports.getCheckpointQuestion = async (req, res, next) => {
  try {
    const week = parseInt(req.params.week, 10);
    const { index } = req.body;
    const session = await ActiveSession.findOne({
      user: req.user._id,
      sessionType: 'checkpoint',
      weekNumber: week,
      expiresAt: { $gt: new Date() },
    });

    if (!session) {
      return res.status(400).json({ message: 'No active checkpoint session. Call /start first.' });
    }

    const questions = session.questions;
    if (index < 0 || index >= questions.length) {
      return res.status(400).json({ message: 'Invalid question index.' });
    }

    res.json({
      question: safeQuestion(questions[index]),
      index,
      total:    questions.length,
    });
  } catch (err) {
    next(err);
  }
};

/** POST /api/roadmap/:week/checkpoint/submit */
exports.submitCheckpoint = async (req, res, next) => {
  try {
    const week = parseInt(req.params.week, 10);
    const { answers, timeTaken } = req.body;
    const session = await ActiveSession.findOne({
      user: req.user._id,
      sessionType: 'checkpoint',
      weekNumber: week,
      expiresAt: { $gt: new Date() },
    });

    if (!session) {
      return res.status(400).json({ message: 'No active checkpoint session.' });
    }

    const questions = session.questions;

    const fullQuestions = questions.map((q) => ({
      _id:           q._id,
      skill:         q.skill,
      topic:         q.topic,
      difficulty:    q.difficulty,
      correctAnswer: q._correctAnswer,
      explanation:   q.explanation,
      bankId:        q.bankId || '',
    }));

    const result = scoreAttemptV2(fullQuestions, answers || {});
    const passed = result.overall >= CHECKPOINT_CONFIG.passingScore;

    const prevCount = await AssessmentAttempt.countDocuments({
      user:       req.user._id,
      type:       'checkpoint',
      weekNumber: week,
    });

    const attempt = await AssessmentAttempt.create({
      user:          req.user._id,
      attemptNumber: prevCount + 1,
      type:          'checkpoint',
      weekNumber:    week,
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
      passed,
    });

    // Update roadmap checkpoint status
    const roadmap = await LearningRoadmap.findOne({ user: req.user._id });
    if (roadmap) {
      const weekIdx = roadmap.weeks.findIndex((w) => w.week === week);
      if (weekIdx !== -1) {
        roadmap.weeks[weekIdx].checkpointResults.push({
          attemptId:   attempt._id,
          score:       result.overall,
          passed,
          attemptedAt: new Date(),
        });

        if (passed) {
          roadmap.weeks[weekIdx].checkpointPassed = true;
          // Unlock next week
          const nextIdx = roadmap.weeks.findIndex((w) => w.week === week + 1);
          if (nextIdx !== -1) {
            roadmap.weeks[nextIdx].unlocked = true;
          }
        }
        roadmap.markModified('weeks');
        await roadmap.save();
      }
    }

    await ActiveSession.deleteOne({ _id: session._id });

    // Build topic-wise breakdown for result display
    const topicBreakdown = {};
    result.answers.forEach((a) => {
      const key = a.topic || a.skill;
      topicBreakdown[key] = topicBreakdown[key] || { correct: 0, total: 0 };
      topicBreakdown[key].total += 1;
      if (a.ok) topicBreakdown[key].correct += 1;
    });

    const weakTopics = Object.entries(topicBreakdown)
      .filter(([, v]) => v.correct / v.total < 0.5)
      .map(([k]) => k);

    // Include explanations for wrong answers
    const reviewItems = result.answers
      .filter((a) => !a.ok)
      .map((a) => ({
        topic:       a.topic,
        skill:       a.skill,
        explanation: a.explanation,
      }));

    res.json({
      attempt,
      passed,
      passingScore:   CHECKPOINT_CONFIG.passingScore,
      topicBreakdown,
      weakTopics,
      reviewItems,
    });
  } catch (err) {
    next(err);
  }
};

/** GET /api/roadmap/:week/checkpoint/history */
exports.getCheckpointHistory = async (req, res, next) => {
  try {
    const week = parseInt(req.params.week, 10);
    const attempts = await AssessmentAttempt.find({
      user:       req.user._id,
      type:       'checkpoint',
      weekNumber: week,
    }).sort({ createdAt: -1 });
    res.json({ attempts });
  } catch (err) {
    next(err);
  }
};
