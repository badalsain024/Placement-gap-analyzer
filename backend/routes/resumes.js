const express = require('express');
const rateLimit = require('express-rate-limit');
const {
  listResumes, createResume, getResume, updateResume, deleteResume,
  uploadResume, downloadOriginal, exportPdf, analyze, analysisHistory, updateSuggestion,
} = require('../controllers/resumeController');
const {
  confirmResumeSkills, startSkillVerification, answerSkillQuestion,
  submitSkillAssessment, getSkillAssessment, getSkillVerificationHistory,
  getSkillVerificationBatch, getVerificationDashboard,
} = require('../controllers/skillVerificationController');

const router = express.Router();
const uploadLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  max: 10,
  message: { message: 'Too many resume uploads. Please wait before trying again.' },
});
const analysisLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 5,
  message: { message: 'Too many resume analyses. Please wait a minute.' },
});
const verifyStartLimiter = rateLimit({
  windowMs: 5 * 60 * 1000,
  max: 5,
  message: { message: 'Too many verification sessions. Please wait before starting another.' },
});
const verifyAnswerLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 30,
  message: { message: 'Too many answer submissions. Please wait a moment.' },
});

router.get('/', listResumes);
router.post('/', createResume);
router.post('/upload', uploadLimiter, uploadResume);
router.get('/analysis/history', analysisHistory);
router.get('/verification/dashboard', getVerificationDashboard);
router.get('/verification/history', getSkillVerificationHistory);
router.put('/:resumeId/skills/confirm', confirmResumeSkills);
router.post('/:resumeId/skill-verification/start', verifyStartLimiter, startSkillVerification);
router.get('/:resumeId/skill-verification/history', getSkillVerificationHistory);
router.get('/:resumeId/skill-verification/batch/:batchId', getSkillVerificationBatch);
router.get('/:resumeId/skill-verification/:assessmentId', getSkillAssessment);
router.post('/:resumeId/skill-verification/:assessmentId/answer', verifyAnswerLimiter, answerSkillQuestion);
router.post('/:resumeId/skill-verification/:assessmentId/submit', verifyAnswerLimiter, submitSkillAssessment);
router.get('/:resumeId', getResume);
router.put('/:resumeId', updateResume);
router.delete('/:resumeId', deleteResume);
router.get('/:resumeId/original', downloadOriginal);
router.get('/:resumeId/export.pdf', exportPdf);
router.post('/:resumeId/analyze', analysisLimiter, analyze);
router.patch('/analysis/:analysisId/suggestions/:suggestionId', updateSuggestion);

module.exports = router;
