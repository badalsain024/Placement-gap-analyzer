const mongoose = require('mongoose');

const answerSchema = new mongoose.Schema({
  questionId:    { type: mongoose.Schema.Types.ObjectId, ref: 'Question' },
  legacyId:      { type: String, default: '' },   // for old bank-id based attempts
  given:         { type: Number, default: null },
  correct:       { type: Number },
  ok:            { type: Boolean },
  skill:         { type: String, default: '' },
  topic:         { type: String, default: '' },
  difficulty:    { type: String, default: '' },
  explanation:   { type: String, default: '' },
}, { _id: false });

const attemptSchema = new mongoose.Schema({
  user:          { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  attemptNumber: { type: Number, default: 1 },
  type:          { type: String, enum: ['baseline', 'retake', 'checkpoint', 'final'], default: 'baseline' },
  weekNumber:    { type: Number, default: null },   // only for checkpoint type
  overall:       { type: Number, default: 0 },
  correct:       { type: Number, default: 0 },
  incorrect:     { type: Number, default: 0 },
  questions:     { type: Number, default: 0 },
  timeTaken:     { type: Number, default: 0 },
  skills:        { type: Map, of: Number, default: {} },
  difficulty: {
    easy:        { type: Number, default: null },
    medium:      { type: Number, default: null },
    hard:        { type: Number, default: null },
    // legacy fields kept for backward compat
    basic:        { type: Number, default: null },
    intermediate: { type: Number, default: null },
    advanced:     { type: Number, default: null },
  },
  topics:        { type: Map, of: Number, default: {} },
  answers:       [answerSchema],
  servedIds:     [{ type: mongoose.Schema.Types.ObjectId, ref: 'Question' }],
  passed:        { type: Boolean, default: null },  // for checkpoints
}, { timestamps: true });

attemptSchema.index({ user: 1, type: 1, weekNumber: 1 });

module.exports = mongoose.model('AssessmentAttempt', attemptSchema);
