const mongoose = require('mongoose');

const questionSchema = new mongoose.Schema({
  skill:         { type: String, required: true, index: true },
  topic:         { type: String, required: true },
  difficulty:    { type: String, enum: ['Easy', 'Medium', 'Hard'], required: true },
  question:      { type: String, required: true },
  options:       { type: [String], required: true },
  correctAnswer: { type: Number, required: true },   // 0-based index — never sent to frontend
  explanation:   { type: String, default: '' },
  type:          { type: String, enum: ['mcq', 'code', 'scenario', 'conceptual'], default: 'mcq' },
  code:          { type: String, default: '' },
  source:        { type: String, enum: ['ai', 'bank'], default: 'bank' },
  bankId:        { type: String, default: '' },      // original id from questions.js if from bank
}, { timestamps: true });

questionSchema.index({ skill: 1, difficulty: 1 });

module.exports = mongoose.model('Question', questionSchema);
