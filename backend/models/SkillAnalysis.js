const mongoose = require('mongoose');

const skillAnalysisSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  attempt: { type: mongoose.Schema.Types.ObjectId, ref: 'AssessmentAttempt', required: true },
  roleId: String,
  narrative: [String],
  strong: [{ id: String, name: String, score: Number, required: Number }],
  weak: [{ id: String, name: String, score: Number, required: Number, gap: Number }],
  gaps: [{ id: String, name: String, score: Number, required: Number, gap: Number, status: String, assessed: Boolean, inRole: Boolean, declared: Boolean }],
  aiGenerated: { type: Boolean, default: false },
}, { timestamps: true });

module.exports = mongoose.model('SkillAnalysis', skillAnalysisSchema);
