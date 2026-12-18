const AssessmentAttempt = require('../models/AssessmentAttempt');
const StudentProfile = require('../models/StudentProfile');
const LearningRoadmap = require('../models/LearningRoadmap');
const { generateRoadmap } = require('../services/aiService');

const TASK_COMPLETION_THRESHOLD = 0.6; // 60% of tasks to unlock checkpoint

exports.getRoadmap = async (req, res, next) => {
  try {
    const roadmap = await LearningRoadmap.findOne({ user: req.user._id }).sort({ createdAt: -1 });
    res.json({ roadmap });
  } catch (err) {
    next(err);
  }
};

exports.buildRoadmap = async (req, res, next) => {
  try {
    const attempt = await AssessmentAttempt.findOne({
      user: req.user._id,
      type: { $in: ['baseline', 'retake', 'final'] },
    }).sort({ createdAt: -1 });

    if (!attempt) return res.status(404).json({ message: 'Take an assessment first.' });

    const profile = await StudentProfile.findOne({ user: req.user._id });

    const roadmapData = await generateRoadmap(
      attempt,
      { role: profile?.role || 'fullstack', studyMinutes: profile?.studyMinutes || 120 },
      profile?.skills || []
    );

    const existing = await LearningRoadmap.findOne({ user: req.user._id });
    const existingWeeks = existing?.weeks || [];
    const existingDoneTasks = existing?.doneTasks
      ? Object.fromEntries(existing.doneTasks instanceof Map
          ? existing.doneTasks
          : Object.entries(existing.doneTasks))
      : {};

    // Preserve unlock and checkpoint progress. Only tasks with matching IDs
    // inherit completion state when the plan is rebuilt.
    roadmapData.weeks = roadmapData.weeks.map((w, i) => {
      const previous = existingWeeks.find((old) => old.week === w.week);
      const newTaskIds = new Set(w.tasks.map((task) => task.id));
      const carriedDoneTasks = {};
      w.tasks.forEach((task) => {
        if (existingDoneTasks[task.id]) carriedDoneTasks[task.id] = true;
      });

      w.tasks.forEach((task) => {
        task.done = !!carriedDoneTasks[task.id];
      });

      return {
        ...w,
        unlocked:           previous ? previous.unlocked : i === 0,
        checkpointUnlocked: previous ? previous.checkpointUnlocked : false,
        checkpointPassed:   previous ? previous.checkpointPassed : false,
        checkpointResults:  previous ? previous.checkpointResults : [],
        _newTaskIds:        Array.from(newTaskIds),
      };
    });

    const doneTasks = existingDoneTasks;
    roadmapData.weeks.forEach((w) => {
      w._newTaskIds.forEach((taskId) => {
        if (doneTasks[taskId] === undefined) doneTasks[taskId] = false;
      });
      delete w._newTaskIds;
    });

    const roadmap = await LearningRoadmap.findOneAndUpdate(
      { user: req.user._id },
      {
        $set: {
          attemptId: attempt._id,
          roleId: roadmapData.roleId,
          dailyMinutes: roadmapData.dailyMinutes,
          weeks: roadmapData.weeks,
          doneTasks,
        },
      },
      { new: true, upsert: true }
    );

    res.json({ roadmap });
  } catch (err) {
    next(err);
  }
};

exports.toggleTask = async (req, res, next) => {
  try {
    const { taskId } = req.body;
    if (!taskId) return res.status(400).json({ message: 'taskId is required.' });
    const roadmap = await LearningRoadmap.findOne({ user: req.user._id });
    if (!roadmap) return res.status(404).json({ message: 'No roadmap found.' });

    const current = roadmap.doneTasks.get(taskId) || false;
    roadmap.doneTasks.set(taskId, !current);

    // Check if checkpoint should be unlocked for any week
    roadmap.weeks.forEach((w, idx) => {
      if (!w.unlocked) return;
      const total = w.tasks.length;
      const done  = w.tasks.filter((t) => roadmap.doneTasks.get(t.id)).length;
      if (done / total >= TASK_COMPLETION_THRESHOLD) {
        roadmap.weeks[idx].checkpointUnlocked = true;
      }
    });

    roadmap.markModified('weeks');
    await roadmap.save();

    res.json({
      doneTasks: Object.fromEntries(roadmap.doneTasks),
      weeks: roadmap.weeks.map((w) => ({
        week:               w.week,
        unlocked:           w.unlocked,
        checkpointUnlocked: w.checkpointUnlocked,
        checkpointPassed:   w.checkpointPassed,
      })),
    });
  } catch (err) {
    next(err);
  }
};
