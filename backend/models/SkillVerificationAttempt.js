const mongoose = require('mongoose');

const skillVerificationAttemptSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  resume: { type: mongoose.Schema.Types.ObjectId, ref: 'Resume', required: true, index: true },
  resumeVersion: { type: Number, required: true },
  batchId: { type: String, required: true, index: true },
  batchOrder: { type: Number, required: true },
  skill: {
    id: { type: String, required: true },
    label: { type: String, required: true },
    category: { type: String, required: true },
  },
  questionSource: {
    type: String,
    enum: ['AI-generated questions', 'Question-bank fallback', 'AI and question-bank'],
    default: 'Question-bank fallback',
  },
  status: { type: String, enum: ['in-progress', 'awaiting-submit', 'completed'], default: 'in-progress' },
  questions: { type: [mongoose.Schema.Types.Mixed], default: [], select: false },
  answers: { type: [mongoose.Schema.Types.Mixed], default: [], select: false },
  currentQuestionIndex: { type: Number, default: 0 },
  servedQuestionIndices: { type: [Number], default: [] },
  result: { type: mongoose.Schema.Types.Mixed, default: null },
  startedAt: { type: Date, default: Date.now },
  completedAt: { type: Date, default: null },
}, { timestamps: true, optimisticConcurrency: true });

skillVerificationAttemptSchema.index({ user: 1, resume: 1, 'skill.id': 1, createdAt: -1 });
skillVerificationAttemptSchema.index({ user: 1, batchId: 1 });

module.exports = mongoose.model('SkillVerificationAttempt', skillVerificationAttemptSchema);
