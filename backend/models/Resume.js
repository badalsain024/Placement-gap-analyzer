const mongoose = require('mongoose');

const resumeSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  title: { type: String, required: true, trim: true, maxlength: 120 },
  template: { type: String, enum: ['classic', 'modern'], default: 'classic' },
  content: { type: mongoose.Schema.Types.Mixed, default: {} },
  rawText: { type: String, default: '' },
  version: { type: Number, default: 1, min: 1 },
  extractedSkills: [{
    id: String,
    label: String,
    category: String,
    matchedTerms: [String],
  }],
  confirmedSkills: [{ type: String }],
  skillsConfirmedAt: { type: Date, default: null },
  skillsConfirmedVersion: { type: Number, default: null },
  sourceFile: {
    name: { type: String, default: '' },
    mimeType: { type: String, default: '' },
    data: { type: Buffer, default: undefined, select: false },
  },
  status: { type: String, enum: ['draft', 'uploaded', 'analyzed'], default: 'draft' },
}, { timestamps: true });

resumeSchema.index({ user: 1, updatedAt: -1 });

module.exports = mongoose.model('Resume', resumeSchema);
