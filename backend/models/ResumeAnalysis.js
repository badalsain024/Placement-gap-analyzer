const mongoose = require('mongoose');

const suggestionSchema = new mongoose.Schema({
  id: { type: String, required: true },
  section: { type: String, required: true },
  issue: { type: String, required: true },
  suggestion: { type: String, required: true },
  proposedText: { type: String, default: '' },
  decision: { type: String, enum: ['pending', 'accepted', 'rejected'], default: 'pending' },
}, { _id: false });

const resumeAnalysisSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  resume: { type: mongoose.Schema.Types.ObjectId, ref: 'Resume', required: true, index: true },
  resumeTitle: { type: String, default: '' },
  targetRole: { type: String, required: true },
  score: { type: Number, required: true, min: 0, max: 100 },
  sections: { type: [mongoose.Schema.Types.Mixed], default: [] },
  strengths: [{ type: String }],
  weaknesses: [{ type: String }],
  missingKeywords: [{ type: String }],
  skillComparison: { type: mongoose.Schema.Types.Mixed, default: {} },
  suggestions: { type: [suggestionSchema], default: [] },
  scoreMethod: { type: String, required: true },
  aiGenerated: { type: Boolean, default: false },
}, { timestamps: true });

resumeAnalysisSchema.index({ user: 1, resume: 1, createdAt: -1 });

module.exports = mongoose.model('ResumeAnalysis', resumeAnalysisSchema);
