const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const express = require('express');
const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
const dotenv = require('dotenv');

dotenv.config({ path: path.join(__dirname, '..', '.env') });
const mongoUri = process.env.MONGODB_URI || '';
let isLoopback = false;
try {
  isLoopback = ['localhost', '127.0.0.1', '::1'].includes(new URL(mongoUri).hostname);
} catch { isLoopback = false; }

const shouldRun = process.env.RUN_RESUME_INTEGRATION_TESTS === '1' && isLoopback;
process.env.JWT_SECRET = 'resume-integration-test-only-secret';
delete process.env.OPENAI_API_KEY;

const User = require('../models/User');
const errorHandler = require('../middleware/errorHandler');
const { protect } = require('../middleware/auth');
const resumeRoutes = require('../routes/resumes');
const { generateResumePdf } = require('../services/resumePdfService');
const SkillVerificationAttempt = require('../models/SkillVerificationAttempt');

test('resume APIs persist records, protect ownership, export files, and retain reports', { skip: !shouldRun }, async () => {
  const uri = new URL(mongoUri);
  uri.pathname = `/resume_feature_test_${process.pid}_${Date.now()}`;
  let server;
  try {
    await mongoose.connect(uri.toString(), { serverSelectionTimeoutMS: 3000 });
    const app = express();
    app.use(express.json({ limit: '1mb' }));
    app.use('/api/resumes', protect, resumeRoutes);
    app.use(errorHandler);
    server = app.listen(0);
    await new Promise((resolve, reject) => {
      server.once('listening', resolve);
      server.once('error', reject);
    });
    const base = `http://127.0.0.1:${server.address().port}/api/resumes`;

    const first = await User.create({
      name: 'Resume Test Student',
      email: `resume-test-${Date.now()}@example.test`,
      password: 'test-password',
      college: 'Test College',
    });
    const second = await User.create({
      name: 'Other Test Student',
      email: `resume-test-other-${Date.now()}@example.test`,
      password: 'test-password',
      college: 'Test College',
    });
    const firstToken = jwt.sign({ id: first._id }, process.env.JWT_SECRET);
    const secondToken = jwt.sign({ id: second._id }, process.env.JWT_SECRET);
    const request = (url, token, options = {}) => fetch(url, {
      ...options,
      headers: { ...(options.headers || {}), ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    });

    const createdResponse = await request(base, firstToken, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: 'Integration Resume',
        template: 'modern',
        content: {
          personal: { fullName: 'Test Student', email: 'student@example.test' },
          summary: 'A verified summary of this student and their software engineering interests.',
          skills: ['JavaScript', 'React', 'Git'],
          education: [{ degree: 'BSc', institution: 'Test University', year: '2026' }],
          projects: [{ name: 'Portfolio', description: 'Built a portfolio site using verified experience.' }],
        },
      }),
    });
    assert.equal(createdResponse.status, 201);
    const created = (await createdResponse.json()).resume;
    assert.ok(created._id);

    const denied = await request(`${base}/${created._id}`, secondToken);
    assert.equal(denied.status, 404);
    const anonymous = await request(base);
    assert.equal(anonymous.status, 401);

    const updatedResponse = await request(`${base}/${created._id}`, firstToken, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: 'Updated Integration Resume' }),
    });
    assert.equal(updatedResponse.status, 200);
    assert.equal((await updatedResponse.json()).resume.title, 'Updated Integration Resume');

    assert.ok(created.extractedSkills.some((skill) => skill.id === 'react'));
    const confirmationResponse = await request(`${base}/${created._id}/skills/confirm`, firstToken, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ skillIds: ['react'] }),
    });
    assert.equal(confirmationResponse.status, 200);
    assert.deepEqual((await confirmationResponse.json()).confirmedSkills, ['react']);

    const startResponse = await request(`${base}/${created._id}/skill-verification/start`, firstToken, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ skillIds: ['react'] }),
    });
    assert.equal(startResponse.status, 201);
    const started = (await startResponse.json()).assessments[0];
    assert.equal(started.skill.id, 'react');
    assert.ok(['AI-generated questions', 'Question-bank fallback', 'AI and question-bank'].includes(started.questionSource));
    assert.equal(started.currentQuestion._correctAnswer, undefined);
    assert.equal(started.currentQuestion.explanation, undefined);
    const foreignAssessment = await request(
      `${base}/${created._id}/skill-verification/${started.assessmentId}`,
      secondToken
    );
    assert.equal(foreignAssessment.status, 404);
    const restoredBatch = await request(
      `${base}/${created._id}/skill-verification/batch/${started.batchId}`,
      firstToken
    );
    assert.equal(restoredBatch.status, 200);
    assert.equal((await restoredBatch.json()).assessments[0].currentQuestion._correctAnswer, undefined);
    const anonymousDashboard = await request(`${base}/verification/dashboard`);
    assert.equal(anonymousDashboard.status, 401);

    let activeQuestion = started.currentQuestion;
    let questionCount = 0;
    let firstAdaptiveStep = null;
    while (activeQuestion) {
      const savedAttempt = await SkillVerificationAttempt.findById(started.assessmentId).select('+questions');
      const question = savedAttempt.questions[savedAttempt.currentQuestionIndex];
      const answerResponse = await request(
        `${base}/${created._id}/skill-verification/${started.assessmentId}/answer`,
        firstToken,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ questionId: activeQuestion._id, answer: question._correctAnswer }),
        }
      );
      assert.equal(answerResponse.status, 200);
      const answerResult = await answerResponse.json();
      questionCount += 1;
      if (questionCount === 1) {
        firstAdaptiveStep = answerResult.nextQuestion?.difficulty;
        if (question.difficulty === 'Medium') assert.equal(firstAdaptiveStep, 'Hard');
      }
      if (answerResult.done) {
        activeQuestion = null;
      } else {
        activeQuestion = answerResult.nextQuestion;
        assert.equal(activeQuestion._correctAnswer, undefined);
        assert.equal(activeQuestion.explanation, undefined);
      }
      assert.ok(questionCount < 10, 'adaptive assessment should finish within its stored question set');
    }

    const submitted = await request(`${base}/${created._id}/skill-verification/${started.assessmentId}/submit`, firstToken, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({}),
    });
    assert.equal(submitted.status, 200);
    const verified = (await submitted.json()).assessment;
    assert.equal(verified.status, 'completed');
    assert.ok(verified.result.accuracy >= 0 && verified.result.accuracy <= 100);
    assert.ok(verified.result.difficultyPerformance);
    assert.ok(verified.result.topicPerformance.length);
    assert.ok(verified.result.interviewPrep.interviewQuestions.length);

    const skillHistoryResponse = await request(`${base}/verification/history`, firstToken);
    assert.equal((await skillHistoryResponse.json()).attempts.length, 1);
    const dashboardResponse = await request(`${base}/verification/dashboard`, firstToken);
    const dashboard = await dashboardResponse.json();
    assert.equal(dashboard.totalResumeSkillsAssessed, 1);
    assert.equal(dashboard.readinessProgress, 100);

    const retakeResponse = await request(`${base}/${created._id}/skill-verification/start`, firstToken, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ skillIds: ['react'] }),
    });
    assert.equal(retakeResponse.status, 201);
    const retake = (await retakeResponse.json()).assessments[0];
    assert.equal(retake.currentQuestion.difficulty, 'Hard');
    const retakeQuestions = await SkillVerificationAttempt.findById(retake.assessmentId).select('+questions');
    for (let index = 0; index < retake.servedQuestionIndices.length; index += 1) {
      const activeIndex = retakeQuestions.servedQuestionIndices[index];
      const question = retakeQuestions.questions[activeIndex];
      const response = await request(
        `${base}/${created._id}/skill-verification/${retake.assessmentId}/answer`,
        firstToken,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            questionId: question._id,
            answer: question._correctAnswer,
          }),
        }
      );
      assert.equal(response.status, 200);
      const result = await response.json();
      if (result.done) break;
      retakeQuestions.servedQuestionIndices.push(result.questionIndex);
    }
    const retakeDoc = await SkillVerificationAttempt.findById(retake.assessmentId).select('+questions +answers');
    assert.equal(retakeDoc.status, 'awaiting-submit');
    const retakeSubmit = await request(`${base}/${created._id}/skill-verification/${retake.assessmentId}/submit`, firstToken, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({}),
    });
    assert.equal(retakeSubmit.status, 200);
    assert.equal((await request(`${base}/verification/history`, firstToken).then((response) => response.json())).attempts.length, 2);

    const staleResumeResponse = await request(`${base}/${created._id}`, firstToken, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        content: {
          personal: { fullName: 'Test Student', email: 'student@example.test' },
          skills: ['JavaScript', 'Git'],
        },
      }),
    });
    assert.equal(staleResumeResponse.status, 200);
    const staleStart = await request(`${base}/${created._id}/skill-verification/start`, firstToken, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ skillIds: ['react'] }),
    });
    assert.equal(staleStart.status, 409);

    const analysisResponse = await request(`${base}/${created._id}/analyze`, firstToken, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ targetRole: 'Full Stack Developer' }),
    });
    assert.equal(analysisResponse.status, 201);
    const analysis = (await analysisResponse.json()).analysis;
    assert.equal(analysis.aiGenerated, false);
    assert.ok(analysis.score >= 0 && analysis.score <= 100);

    const historyResponse = await request(`${base}/analysis/history`, firstToken);
    assert.equal(historyResponse.status, 200);
    assert.equal((await historyResponse.json()).analyses.length, 1);

    const pdfResponse = await request(`${base}/${created._id}/export.pdf`, firstToken);
    assert.equal(pdfResponse.status, 200);
    assert.equal(pdfResponse.headers.get('content-type'), 'application/pdf');
    assert.equal(Buffer.from(await pdfResponse.arrayBuffer()).subarray(0, 5).toString(), '%PDF-');

    const uploadBuffer = await generateResumePdf({ title: 'Uploaded', template: 'classic' }, {
      personal: { fullName: 'Uploaded Test Resume' },
      summary: 'Text extraction is exercised by this uploaded resume document.',
    });
    const form = new FormData();
    form.append('resume', new Blob([uploadBuffer], { type: 'application/pdf' }), 'uploaded.pdf');
    const uploadResponse = await request(`${base}/upload`, firstToken, { method: 'POST', body: form });
    assert.equal(uploadResponse.status, 201);
    const uploaded = (await uploadResponse.json()).resume;
    assert.match(uploaded.rawText, /Uploaded Test Resume/);

    const foreignOriginal = await request(`${base}/${uploaded._id}/original`, secondToken);
    assert.equal(foreignOriginal.status, 404);
    const original = await request(`${base}/${uploaded._id}/original`, firstToken);
    assert.equal(original.status, 200);
    assert.equal(Buffer.from(await original.arrayBuffer()).length, uploadBuffer.length);

    const deleted = await request(`${base}/${created._id}`, firstToken, { method: 'DELETE' });
    assert.equal(deleted.status, 200);
    const retainedHistory = await request(`${base}/analysis/history`, firstToken);
    assert.equal((await retainedHistory.json()).analyses.length, 1);
  } finally {
    if (server?.listening) await new Promise((resolve) => server.close(resolve));
    if (mongoose.connection.readyState) {
      await mongoose.connection.dropDatabase();
      await mongoose.disconnect();
    }
  }
});
