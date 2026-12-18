const crypto = require('crypto');
const mongoose = require('mongoose');
const Resume = require('../models/Resume');
const SkillVerificationAttempt = require('../models/SkillVerificationAttempt');
const { generateAssessmentQuestions } = require('../services/questionService');
const { getResumeSkill } = require('../data/resumeSkillCatalog');
const {
  chooseQuestionIndex,
  chooseInitialQuestionIndex,
  safeQuestion,
  scoreSkillAttempt,
  makeInterviewQuestions,
} = require('../services/skillVerificationService');

async function findOwnedResume(req, resumeId) {
  if (!mongoose.isValidObjectId(resumeId)) return null;
  return Resume.findOne({ _id: resumeId, user: req.user._id });
}

function publicAttempt(attempt) {
  const skill = attempt.skill || {};
  return {
    assessmentId: attempt._id,
    batchId: attempt.batchId,
    resume: attempt.resume,
    resumeTitle: attempt.resumeTitle,
    resumeVersion: attempt.resumeVersion,
    skill,
    questionSource: attempt.questionSource || 'Question-bank fallback',
    status: attempt.status,
    total: attempt.questions?.length || attempt.result?.total || 0,
    currentQuestion: attempt.currentQuestionIndex >= 0
      ? safeQuestion(attempt.questions[attempt.currentQuestionIndex] || {})
      : null,
    currentQuestionIndex: attempt.currentQuestionIndex,
    servedQuestionIndices: attempt.servedQuestionIndices || [],
    result: attempt.result || null,
    startedAt: attempt.startedAt,
    completedAt: attempt.completedAt,
    createdAt: attempt.createdAt,
  };
}

exports.confirmResumeSkills = async (req, res, next) => {
  try {
    const resume = await findOwnedResume(req, req.params.resumeId);
    if (!resume) return res.status(404).json({ message: 'Resume not found.' });
    const skillIds = req.body.skillIds;
    if (!Array.isArray(skillIds) || skillIds.length > 20 || skillIds.some((id) => typeof id !== 'string')) {
      return res.status(400).json({ message: 'Select valid extracted resume skills to confirm.' });
    }
    const extractedIds = new Set((resume.extractedSkills || []).map((skill) => skill.id));
    const confirmedSkills = [...new Set(skillIds)];
    if (confirmedSkills.some((id) => !extractedIds.has(id))) {
      return res.status(400).json({ message: 'Only skills extracted from this resume can be confirmed.' });
    }
    resume.confirmedSkills = confirmedSkills;
    resume.skillsConfirmedAt = new Date();
    resume.skillsConfirmedVersion = resume.version;
    await resume.save();
    res.json({
      confirmedSkills: resume.confirmedSkills,
      skillsConfirmedAt: resume.skillsConfirmedAt,
      resumeVersion: resume.version,
    });
  } catch (err) { next(err); }
};

exports.startSkillVerification = async (req, res, next) => {
  try {
    const resume = await findOwnedResume(req, req.params.resumeId);
    if (!resume) return res.status(404).json({ message: 'Resume not found.' });
    if (!resume.skillsConfirmedAt || resume.skillsConfirmedVersion !== resume.version) {
      return res.status(409).json({ message: 'Review and confirm extracted skills for the current resume version first.' });
    }
    const requestedIds = req.body.skillIds;
    if (!Array.isArray(requestedIds) || requestedIds.length < 1 || requestedIds.length > 5) {
      return res.status(400).json({ message: 'Choose between 1 and 5 skills for a verification session.' });
    }
    const skillIds = [...new Set(requestedIds)];
    if (skillIds.length !== requestedIds.length || skillIds.some((id) => !resume.confirmedSkills.includes(id))) {
      return res.status(400).json({ message: 'You can only assess skills you confirmed from this resume.' });
    }
    const skillDefinitions = skillIds.map((id) => getResumeSkill(id));
    if (skillDefinitions.some((skill) => !skill)) return res.status(400).json({ message: 'One or more selected skills are not supported.' });

    const batchId = crypto.randomUUID();
    const prepared = [];
    for (const [batchOrder, skill] of skillDefinitions.entries()) {
      const previous = await SkillVerificationAttempt.findOne({
        user: req.user._id,
        resume: resume._id,
        'skill.id': skill.id,
        status: 'completed',
      }).sort({ createdAt: -1 }).select('result');
      const previousScore = previous?.result?.accuracy;
      const startingDifficulty = previousScore === undefined
        ? 'Medium'
        : previousScore < 40 ? 'Easy' : previousScore >= 80 ? 'Hard' : 'Medium';
      const questions = await generateAssessmentQuestions({
        userId: req.user._id,
        skills: [skill.questionSkill],
        role: 'technical interview',
        type: 'skill-verification',
        topics: skill.topics,
        prevPerformance: previousScore === undefined ? null : { [startingDifficulty.toLowerCase()]: previousScore },
        config: { easy: 2, medium: 2, hard: 2 },
      });
      const uniqueQuestions = questions
        .filter((question) => question?._correctAnswer !== undefined && Array.isArray(question.options))
        .map((question) => ({ ...question, skill: skill.id }));
      if (uniqueQuestions.length < 3) {
        return res.status(422).json({
          message: `Not enough questions are available for ${skill.name} yet. Try again later or choose another confirmed skill.`,
        });
      }
      const currentQuestionIndex = chooseInitialQuestionIndex(uniqueQuestions, startingDifficulty);
      prepared.push({
        user: req.user._id,
        resume: resume._id,
        resumeTitle: resume.title,
        resumeVersion: resume.version,
        batchId,
        batchOrder,
        skill: { id: skill.id, label: skill.name, category: skill.category },
        questionSource: uniqueQuestions.every((question) => question.source === 'ai')
          ? 'AI-generated questions'
          : uniqueQuestions.some((question) => question.source === 'ai')
            ? 'AI and question-bank'
            : 'Question-bank fallback',
        status: 'in-progress',
        questions: uniqueQuestions,
        answers: [],
        currentQuestionIndex,
        servedQuestionIndices: [currentQuestionIndex],
      });
    }

    const attempts = await SkillVerificationAttempt.create(prepared);
    res.status(201).json({
      batchId,
      assessments: attempts.map(publicAttempt),
      message: 'Each selected skill has a separate assessment. Answers are evaluated on the server after each response.',
    });
  } catch (err) { next(err); }
};

exports.answerSkillQuestion = async (req, res, next) => {
  try {
    const { resumeId, assessmentId } = req.params;
    if (!mongoose.isValidObjectId(resumeId)) return res.status(400).json({ message: 'Invalid resume id.' });
    if (!mongoose.isValidObjectId(assessmentId)) return res.status(400).json({ message: 'Invalid assessment id.' });
    const attempt = await SkillVerificationAttempt.findOne({
      _id: assessmentId,
      resume: resumeId,
      user: req.user._id,
      status: 'in-progress',
    }).select('+questions +answers');
    if (!attempt) return res.status(404).json({ message: 'Active skill assessment not found.' });

    const index = attempt.currentQuestionIndex;
    const question = attempt.questions[index];
    if (!question || String(question._id) !== String(req.body.questionId)) {
      return res.status(409).json({ message: 'This is not the active question for the assessment.' });
    }
    if (!Number.isInteger(req.body.answer) || req.body.answer < 0 || req.body.answer >= question.options.length) {
      return res.status(400).json({ message: 'Choose one of the available answer options.' });
    }
    if (attempt.answers.some((answer) => answer.questionIndex === index)) {
      return res.status(409).json({ message: 'This question has already been answered.' });
    }

    const correct = req.body.answer === question._correctAnswer;
    attempt.answers.push({
      questionIndex: index,
      questionId: question._id,
      given: req.body.answer,
      correctAnswer: question._correctAnswer,
      ok: correct,
      topic: question.topic,
      difficulty: question.difficulty,
      explanation: question.explanation || '',
    });
    const nextIndex = chooseQuestionIndex(
      attempt.questions,
      attempt.servedQuestionIndices,
      question.difficulty,
      correct
    );
    if (nextIndex === -1) {
      attempt.status = 'awaiting-submit';
      attempt.currentQuestionIndex = -1;
    } else {
      attempt.servedQuestionIndices.push(nextIndex);
      attempt.currentQuestionIndex = nextIndex;
    }
    await attempt.save();
    res.json({
      done: attempt.status === 'awaiting-submit',
      nextQuestion: attempt.currentQuestionIndex < 0 ? null : safeQuestion(attempt.questions[attempt.currentQuestionIndex]),
      questionIndex: attempt.currentQuestionIndex,
      total: attempt.questions.length,
      answered: attempt.answers.length,
    });
  } catch (err) { next(err); }
};

exports.submitSkillAssessment = async (req, res, next) => {
  try {
    const { resumeId, assessmentId } = req.params;
    if (!mongoose.isValidObjectId(resumeId)) return res.status(400).json({ message: 'Invalid resume id.' });
    if (!mongoose.isValidObjectId(assessmentId)) return res.status(400).json({ message: 'Invalid assessment id.' });
    const attempt = await SkillVerificationAttempt.findOne({
      _id: assessmentId,
      resume: resumeId,
      user: req.user._id,
      status: 'awaiting-submit',
    }).select('+questions +answers');
    if (!attempt) return res.status(409).json({ message: 'Answer the remaining assessment questions before submitting.' });
    if (attempt.answers.length !== attempt.servedQuestionIndices.length) {
      return res.status(409).json({ message: 'Not all served questions have an answer.' });
    }

    const result = scoreSkillAttempt(attempt.questions, attempt.answers);
    const practiceQuestions = await generateAssessmentQuestions({
      userId: req.user._id,
      skills: [getResumeSkill(attempt.skill.id).questionSkill],
      role: 'technical interview',
      type: 'skill-verification',
      topics: result.prepTopics,
      config: { easy: 1, medium: 1, hard: 0 },
    });
    const servedQuestionIds = new Set(attempt.questions.map((question) => String(question._id)));
    const practices = practiceQuestions
      .filter((question) => !servedQuestionIds.has(String(question._id)))
      .slice(0, 3)
      .map((question) => ({
        questionId: question._id,
        question: question.question,
        type: question.type,
        code: question.code || '',
        options: question.options,
        topic: question.topic,
        difficulty: question.difficulty,
        correctAnswer: question._correctAnswer,
        explanation: question.explanation || '',
      }));
    result.interviewPrep = {
      weakTopics: result.weakTopics,
      revisionTopics: result.prepTopics,
      interviewQuestions: makeInterviewQuestions(attempt.skill, result.prepTopics),
      additionalPractice: practices,
      practiceSource: practices.some((question) => practiceQuestions.some((candidate) =>
        String(candidate._id) === String(question.questionId) && candidate.source === 'ai'
      )) ? 'AI-generated questions' : 'Question-bank fallback',
      disclaimer: 'Practice prompts and short quizzes support interview preparation but cannot guarantee interview success.',
    };
    attempt.result = result;
    attempt.status = 'completed';
    attempt.completedAt = new Date();
    attempt.markModified('result');
    await attempt.save();
    res.json({ assessment: publicAttempt(attempt) });
  } catch (err) { next(err); }
};

exports.getSkillAssessment = async (req, res, next) => {
  try {
    const { resumeId, assessmentId } = req.params;
    if (!mongoose.isValidObjectId(resumeId) || !mongoose.isValidObjectId(assessmentId)) {
      return res.status(400).json({ message: 'Invalid resume or assessment id.' });
    }
    const attempt = await SkillVerificationAttempt.findOne({
      _id: assessmentId,
      resume: resumeId,
      user: req.user._id,
    }).select('+questions');
    if (!attempt) return res.status(404).json({ message: 'Skill assessment not found.' });
    const result = publicAttempt(attempt);
    if (attempt.status === 'in-progress') {
      result.currentQuestion = safeQuestion(attempt.questions[attempt.currentQuestionIndex]);
    }
    res.json({ assessment: result });
  } catch (err) { next(err); }
};

exports.getSkillVerificationBatch = async (req, res, next) => {
  try {
    const { resumeId, batchId } = req.params;
    if (!mongoose.isValidObjectId(resumeId)) return res.status(400).json({ message: 'Invalid resume id.' });
    const attempts = await SkillVerificationAttempt.find({
      resume: resumeId,
      batchId,
      user: req.user._id,
    }).sort({ batchOrder: 1 }).select('+questions');
    if (!attempts.length) return res.status(404).json({ message: 'Skill verification session not found.' });
    res.json({ batchId, assessments: attempts.map(publicAttempt) });
  } catch (err) { next(err); }
};

exports.getSkillVerificationHistory = async (req, res, next) => {
  try {
    const query = { user: req.user._id };
    if (req.params.resumeId) {
      if (!mongoose.isValidObjectId(req.params.resumeId)) return res.status(400).json({ message: 'Invalid resume id.' });
      query.resume = req.params.resumeId;
    }
    const attempts = await SkillVerificationAttempt.find(query)
      .sort({ createdAt: -1 })
      .select('-questions -answers')
      .lean();
    res.json({ attempts });
  } catch (err) { next(err); }
};

exports.getVerificationDashboard = async (req, res, next) => {
  try {
    const resumes = await Resume.find({ user: req.user._id })
      .select('title version confirmedSkills skillsConfirmedAt skillsConfirmedVersion')
      .lean();
    const activeResumes = resumes.filter((resume) =>
      resume.skillsConfirmedAt && resume.skillsConfirmedVersion === resume.version
    );
    const attempts = activeResumes.length
      ? await SkillVerificationAttempt.find({
          user: req.user._id,
          resume: { $in: activeResumes.map((resume) => resume._id) },
          status: 'completed',
        }).sort({ createdAt: -1 }).select('resume resumeVersion skill result completedAt').lean()
      : [];
    const latestBySkill = new Map();
    attempts.forEach((attempt) => {
      const resume = activeResumes.find((item) => String(item._id) === String(attempt.resume));
      if (!resume || resume.version !== attempt.resumeVersion) return;
      const key = `${attempt.resume}:${attempt.skill.id}`;
      if (!latestBySkill.has(key)) latestBySkill.set(key, attempt);
    });

    const demonstrated = [];
    const needsImprovement = [];
    const notYetDemonstrated = [];
    const confirmedCount = new Set();
    for (const resume of activeResumes) {
      for (const skillId of resume.confirmedSkills || []) {
        const key = `${resume._id}:${skillId}`;
        if (confirmedCount.has(key)) continue;
        confirmedCount.add(key);
        const attempt = latestBySkill.get(key);
        const item = {
          skillId,
          skill: attempt?.skill.label || getResumeSkill(skillId)?.name || skillId,
          resumeId: resume._id,
          resumeTitle: resume.title,
          accuracy: attempt?.result?.accuracy ?? null,
          assessmentDate: attempt?.completedAt || null,
        };
        if (!attempt || attempt.result?.accuracy < 40) notYetDemonstrated.push(item);
        else if (attempt.result.accuracy < 60) needsImprovement.push(item);
        else demonstrated.push(item);
      }
    }
    const completed = [...latestBySkill.values()];
    const readinessProgress = completed.length
      ? Math.round(completed.reduce((sum, item) => sum + item.result.accuracy, 0) / completed.length)
      : null;
    const latestAssessmentDate = completed
      .map((item) => item.completedAt)
      .filter(Boolean)
      .sort((a, b) => new Date(b) - new Date(a))[0] || null;

    res.json({
      totalResumeSkillsAssessed: completed.length,
      totalConfirmedSkills: confirmedCount.size,
      demonstrated,
      needsImprovement,
      notYetDemonstrated,
      latestAssessmentDate,
      readinessProgress,
      disclaimer: 'Progress summarizes stored quiz attempts for the selected resume versions. It is an interview-preparation indicator, not proof of mastery.',
    });
  } catch (err) { next(err); }
};

exports._private = { findOwnedResume, publicAttempt };
