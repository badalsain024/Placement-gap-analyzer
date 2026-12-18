const AssessmentAttempt = require('../models/AssessmentAttempt');
const StudentProfile = require('../models/StudentProfile');
const SkillAnalysis = require('../models/SkillAnalysis');
const { generateAnalysis } = require('../services/aiService');

exports.getAnalysis = async (req, res, next) => {
  try {
    const attempt = await AssessmentAttempt.findOne({
      user: req.user._id,
      type: { $in: ['baseline', 'retake', 'final'] },
    }).sort({ createdAt: -1 });
    if (!attempt) return res.status(404).json({ message: 'No assessment found. Take an assessment first.' });

    const profile = await StudentProfile.findOne({ user: req.user._id });

    // Return cached analysis if it's for the same attempt
    const cached = await SkillAnalysis.findOne({ user: req.user._id, attempt: attempt._id });
    if (cached) return res.json({ analysis: cached });

    const result = await generateAnalysis(
      attempt,
      { role: profile?.role || 'fullstack', studyMinutes: profile?.studyMinutes || 120 },
      profile?.skills || []
    );

    const analysis = await SkillAnalysis.create({
      user: req.user._id,
      attempt: attempt._id,
      roleId: profile?.role || 'fullstack',
      narrative: result.narrative,
      strong: result.strong,
      weak: result.weak,
      gaps: result.gaps,
      aiGenerated: result.aiGenerated,
    });

    res.json({ analysis });
  } catch (err) {
    next(err);
  }
};
