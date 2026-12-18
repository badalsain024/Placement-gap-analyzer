const AssessmentAttempt = require('../models/AssessmentAttempt');
const LearningRoadmap = require('../models/LearningRoadmap');

/** GET /api/progress */
exports.getProgress = async (req, res, next) => {
  try {
    const [baselineAttempts, checkpointAttempts, roadmap] = await Promise.all([
      AssessmentAttempt.find({
        user: req.user._id,
        type: { $in: ['baseline', 'retake', 'final'] },
      }).sort({ createdAt: 1 }).lean(),
      AssessmentAttempt.find({
        user: req.user._id,
        type: 'checkpoint',
      }).sort({ createdAt: 1 }).lean(),
      LearningRoadmap.findOne({ user: req.user._id }).lean(),
    ]);

    // Build weekly checkpoint summary (best attempt per week)
    const weeklyBest = {};
    checkpointAttempts.forEach((a) => {
      const w = a.weekNumber;
      if (!weeklyBest[w] || a.overall > weeklyBest[w].overall) {
        weeklyBest[w] = a;
      }
    });

    // Skill progression across all attempts (baseline + checkpoints)
    const allAttempts = [
      ...baselineAttempts.map((a) => ({ ...a, label: `Attempt ${a.attemptNumber}` })),
      ...[1, 2, 3, 4].map((w) => weeklyBest[w]
        ? { ...weeklyBest[w], label: `Week ${w} Checkpoint` }
        : null
      ).filter(Boolean),
    ].sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));

    // Collect all skill keys
    const skillKeys = new Set();
    allAttempts.forEach((a) => {
      const s = a.skills instanceof Map ? Object.fromEntries(a.skills) : (a.skills || {});
      Object.keys(s).forEach((k) => skillKeys.add(k));
    });

    const skillProgression = {};
    skillKeys.forEach((skill) => {
      skillProgression[skill] = allAttempts.map((a) => {
        const s = a.skills instanceof Map ? Object.fromEntries(a.skills) : (a.skills || {});
        return { label: a.label, value: s[skill] ?? null, date: a.createdAt };
      });
    });

    // Roadmap task completion
    let tasksDone = 0, tasksTotal = 0;
    if (roadmap) {
      tasksTotal = roadmap.weeks.reduce((s, w) => s + w.tasks.length, 0);
      tasksDone  = [...(roadmap.doneTasks instanceof Map
        ? roadmap.doneTasks.values()
        : Object.values(roadmap.doneTasks || {}))].filter(Boolean).length;
    }

    res.json({
      baselineAttempts,
      weeklyCheckpoints: weeklyBest,
      allAttempts,
      skillProgression,
      roadmapProgress: { done: tasksDone, total: tasksTotal },
      weekStatus: roadmap
        ? roadmap.weeks.map((w) => ({
            week:               w.week,
            unlocked:           w.unlocked,
            checkpointUnlocked: w.checkpointUnlocked,
            checkpointPassed:   w.checkpointPassed,
            tasksDone:          w.tasks.filter((t) => roadmap.doneTasks?.get?.(t.id) || roadmap.doneTasks?.[t.id]).length,
            tasksTotal:         w.tasks.length,
          }))
        : [],
    });
  } catch (err) {
    next(err);
  }
};

/** GET /api/progress/weekly */
exports.getWeeklyProgress = async (req, res, next) => {
  try {
    const attempts = await AssessmentAttempt.find({
      user: req.user._id,
      type: 'checkpoint',
    }).sort({ createdAt: 1 }).lean();

    const byWeek = {};
    attempts.forEach((a) => {
      const w = a.weekNumber;
      byWeek[w] = byWeek[w] || [];
      byWeek[w].push({
        attemptNumber: a.attemptNumber,
        overall:       a.overall,
        passed:        a.passed,
        difficulty:    a.difficulty,
        topics:        a.topics instanceof Map ? Object.fromEntries(a.topics) : (a.topics || {}),
        createdAt:     a.createdAt,
      });
    });

    res.json({ byWeek });
  } catch (err) {
    next(err);
  }
};
