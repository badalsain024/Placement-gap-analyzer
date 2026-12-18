const AssessmentAttempt = require('../models/AssessmentAttempt');
const StudentProfile = require('../models/StudentProfile');
const LearningRoadmap = require('../models/LearningRoadmap');

exports.getDashboard = async (req, res, next) => {
  try {
    const [profile, attempts, roadmap] = await Promise.all([
      StudentProfile.findOne({ user: req.user._id }),
      AssessmentAttempt.find({
        user: req.user._id,
        type: { $in: ['baseline', 'retake', 'final'] },
      }).sort({ createdAt: 1 }),
      LearningRoadmap.findOne({ user: req.user._id }),
    ]);

    const latest = attempts[attempts.length - 1] || null;
    const first = attempts[0] || null;

    let doneTasks = 0, totalTasks = 0;
    if (roadmap) {
      totalTasks = roadmap.weeks.reduce((s, w) => s + w.tasks.length, 0);
      doneTasks = [...roadmap.doneTasks.values()].filter(Boolean).length;
    }

    // Strongest and weakest skill from latest attempt
    let strongestSkill = null, weakestSkill = null;
    if (latest) {
      const skillsObj = Object.fromEntries(latest.skills);
      const entries = Object.entries(skillsObj);
      if (entries.length) {
        entries.sort((a, b) => b[1] - a[1]);
        strongestSkill = entries[0][0];
        weakestSkill = entries[entries.length - 1][0];
      }
    }

    const avgAccuracy = attempts.length
      ? Math.round(attempts.reduce((s, a) => s + a.overall, 0) / attempts.length)
      : 0;

    res.json({
      user: req.user.toSafeObject(),
      profile,
      stats: {
        totalAttempts: attempts.length,
        latestScore: latest?.overall ?? null,
        avgAccuracy,
        strongestSkill,
        weakestSkill,
        roadmapDone: doneTasks,
        roadmapTotal: totalTasks,
      },
      latest,
      first,
      attempts,
    });
  } catch (err) {
    next(err);
  }
};
