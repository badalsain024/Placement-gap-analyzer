const express = require('express');
const router  = express.Router();
const {
  startAssessment, getQuestion, nextQuestion,
  submitAssessment, getHistory, getLatest,
} = require('../controllers/assessmentController');
const { protect } = require('../middleware/auth');
const rateLimit = require('express-rate-limit');

const submitLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 10,
  message: { message: 'Too many submissions. Please wait a minute.' },
});

router.use(protect);
router.get('/start',        startAssessment);
router.post('/question',    getQuestion);
router.post('/next',        nextQuestion);   // backward compat
router.post('/submit',      submitLimiter, submitAssessment);
router.get('/history',      getHistory);
router.get('/latest',       getLatest);

module.exports = router;
