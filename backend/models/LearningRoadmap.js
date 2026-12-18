const mongoose = require('mongoose');

const taskSchema = new mongoose.Schema({
  id:         String,
  week:       Number,
  skill:      String,
  skillName:  String,
  title:      String,
  topics:     [String],
  minutes:    Number,
  difficulty: String,
  desc:       String,
  done:       { type: Boolean, default: false },
}, { _id: false });

const checkpointResultSchema = new mongoose.Schema({
  attemptId:   { type: mongoose.Schema.Types.ObjectId, ref: 'AssessmentAttempt' },
  score:       Number,
  passed:      Boolean,
  attemptedAt: { type: Date, default: Date.now },
}, { _id: false });

const weekSchema = new mongoose.Schema({
  week:              Number,
  focus:             [String],
  objectives:        [String],
  tasks:             [taskSchema],
  unlocked:          { type: Boolean, default: false },
  checkpointUnlocked:{ type: Boolean, default: false },
  checkpointPassed:  { type: Boolean, default: false },
  checkpointResults: [checkpointResultSchema],
}, { _id: false });

const roadmapSchema = new mongoose.Schema({
  user:         { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  attemptId:    { type: mongoose.Schema.Types.ObjectId, ref: 'AssessmentAttempt' },
  roleId:       String,
  dailyMinutes: Number,
  weeks:        [weekSchema],
  doneTasks:    { type: Map, of: Boolean, default: {} },
}, { timestamps: true });

module.exports = mongoose.model('LearningRoadmap', roadmapSchema);
