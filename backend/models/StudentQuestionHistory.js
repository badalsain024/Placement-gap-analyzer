const mongoose = require('mongoose');

const historySchema = new mongoose.Schema({
  user:           { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  question:       { type: mongoose.Schema.Types.ObjectId, ref: 'Question', required: true },
  assessmentType: { type: String, enum: ['baseline', 'retake', 'checkpoint', 'final', 'skill-verification'], default: 'baseline' },
  weekNumber:     { type: Number, default: null },
  attemptDate:    { type: Date, default: Date.now },
}, { timestamps: false });

historySchema.index({ user: 1, question: 1 });
historySchema.index({ user: 1, attemptDate: -1 });

module.exports = mongoose.model('StudentQuestionHistory', historySchema);
