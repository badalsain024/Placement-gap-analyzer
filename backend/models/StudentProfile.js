const mongoose = require('mongoose');

const projectSchema = new mongoose.Schema({
  name: String,
  tech: String,
  description: String,
}, { _id: false });

const certSchema = new mongoose.Schema({
  name: String,
  issuer: String,
  year: String,
}, { _id: false });

const studentProfileSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
  cgpa: { type: String, default: '' },
  tenth: { type: String, default: '' },
  twelfth: { type: String, default: '' },
  backlogs: { type: String, default: '0' },
  phone: { type: String, default: '' },
  role: { type: String, default: 'fullstack' },
  domain: { type: String, default: 'Product / Software' },
  studyMinutes: { type: Number, default: 120 },
  timeline: { type: String, default: '2–3 months' },
  projects: [projectSchema],
  certs: [certSchema],
  skills: [{ type: String }],
  setupDone: { type: Boolean, default: false },
}, { timestamps: true });

module.exports = mongoose.model('StudentProfile', studentProfileSchema);
