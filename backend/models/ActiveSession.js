const mongoose = require('mongoose');

const activeSessionSchema = new mongoose.Schema({
  user:             { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  sessionType:      { type: String, enum: ['assessment', 'checkpoint'], required: true },
  assessmentType:   { type: String, enum: ['baseline', 'retake', 'checkpoint', 'final'], default: 'baseline' },
  weekNumber:       { type: Number, default: null },
  questions:        { type: [mongoose.Schema.Types.Mixed], default: [] },
  expiresAt:        { type: Date, required: true },
}, { timestamps: true });

activeSessionSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
activeSessionSchema.index({ user: 1, sessionType: 1, weekNumber: 1 });

module.exports = mongoose.model('ActiveSession', activeSessionSchema);
