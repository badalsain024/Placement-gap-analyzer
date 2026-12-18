const express = require('express');
const router  = express.Router();
const { getAnalysis }                    = require('../controllers/analysisController');
const { getRoadmap, buildRoadmap, toggleTask } = require('../controllers/roadmapController');
const { getDashboard }                   = require('../controllers/dashboardController');
const { getProgress, getWeeklyProgress } = require('../controllers/progressController');
const {
  getCheckpointStatus, startCheckpoint, getCheckpointQuestion,
  submitCheckpoint, getCheckpointHistory,
} = require('../controllers/checkpointController');
const { protect } = require('../middleware/auth');
const rateLimit = require('express-rate-limit');

const aiLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 5,
  message: { message: 'Too many AI requests. Please wait a minute.' },
});

// Analysis
router.get('/analysis', protect, aiLimiter, getAnalysis);

// Roadmap
router.get('/roadmap',        protect, getRoadmap);
router.post('/roadmap/build', protect, buildRoadmap);
router.post('/roadmap/toggle',protect, toggleTask);

// Weekly checkpoints
router.get( '/roadmap/:week/checkpoint/status',   protect, getCheckpointStatus);
router.post('/roadmap/:week/checkpoint/start',    protect, startCheckpoint);
router.post('/roadmap/:week/checkpoint/question', protect, getCheckpointQuestion);
router.post('/roadmap/:week/checkpoint/submit',   protect, submitCheckpoint);
router.get( '/roadmap/:week/checkpoint/history',  protect, getCheckpointHistory);

// Progress
router.get('/progress',        protect, getProgress);
router.get('/progress/weekly', protect, getWeeklyProgress);

// Dashboard
router.get('/dashboard', protect, getDashboard);

module.exports = router;
