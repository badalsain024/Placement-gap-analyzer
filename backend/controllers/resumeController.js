const path = require('path');
const mongoose = require('mongoose');
const multer = require('multer');
const mammoth = require('mammoth');
const { PDFParse } = require('pdf-parse');
const Resume = require('../models/Resume');
const ResumeAnalysis = require('../models/ResumeAnalysis');
const StudentProfile = require('../models/StudentProfile');
const AssessmentAttempt = require('../models/AssessmentAttempt');
const { analyzeResume, contentToText } = require('../services/resumeAnalysisService');
const { generateResumePdf } = require('../services/resumePdfService');
const { extractResumeSkills } = require('../data/resumeSkillCatalog');

const MAX_FILE_SIZE = 5 * 1024 * 1024;
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_FILE_SIZE, files: 1 },
  fileFilter(req, file, callback) {
    const extension = path.extname(file.originalname).toLowerCase();
    if (!['.pdf', '.docx'].includes(extension)) {
      const error = new Error('Only PDF and DOCX resumes are supported.');
      error.statusCode = 400;
      return callback(error);
    }
    callback(null, true);
  },
});

const text = (value, limit = 5000) => typeof value === 'string' ? value.trim().slice(0, limit) : '';
const list = (value, limit = 50) => Array.isArray(value) ? value.slice(0, limit).map((item) => text(item, 500)) : [];
const objectList = (value, fields) => Array.isArray(value)
  ? value.slice(0, 30).map((item) => Object.fromEntries(fields.map((field) => [field, text(item?.[field])])))
  : [];

function normalizeContent(value = {}) {
  const personal = value.personal && typeof value.personal === 'object' ? value.personal : {};
  return {
    personal: Object.fromEntries(
      ['fullName', 'email', 'phone', 'location', 'linkedin', 'github', 'portfolio']
        .map((field) => [field, text(personal[field], 300)])
    ),
    summary: text(value.summary),
    education: objectList(value.education, ['degree', 'institution', 'year', 'details']),
    skills: list(value.skills),
    projects: objectList(value.projects, ['name', 'technologies', 'description', 'link']),
    experience: objectList(value.experience, ['title', 'company', 'duration', 'description']),
    certifications: objectList(value.certifications, ['name', 'issuer', 'year']),
    achievements: list(value.achievements),
    languages: list(value.languages),
  };
}

function resumeTextForSkillExtraction(rawText, content) {
  return [rawText || '', contentToText(content)].filter(Boolean).join('\n');
}

function ownerQuery(req, id) {
  if (!mongoose.isValidObjectId(id)) return null;
  return { _id: id, user: req.user._id };
}

async function findOwnedResume(req, id, includeFile = false) {
  const query = ownerQuery(req, id);
  if (!query) return null;
  let finder = Resume.findOne(query);
  if (includeFile) finder = finder.select('+sourceFile.data');
  return finder;
}

function safeResume(resume) {
  const result = resume.toObject ? resume.toObject() : resume;
  if (result.sourceFile) delete result.sourceFile.data;
  return result;
}

function parseUpload(file) {
  const extension = path.extname(file.originalname).toLowerCase();
  if (extension === '.pdf') {
    if (file.mimetype !== 'application/pdf' || file.buffer.subarray(0, 5).toString() !== '%PDF-') {
      const error = new Error('The uploaded file is not a valid PDF document.');
      error.statusCode = 400;
      throw error;
    }
    const parser = new PDFParse({ data: file.buffer });
    return parser.getText()
      .then((result) => result.text || '')
      .finally(() => parser.destroy());
  }
  if (file.mimetype !== 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' ||
      file.buffer.subarray(0, 2).toString() !== 'PK') {
    const error = new Error('The uploaded file is not a valid DOCX document.');
    error.statusCode = 400;
    throw error;
  }
  return mammoth.extractRawText({ buffer: file.buffer }).then((result) => result.value || '');
}

exports.listResumes = async (req, res, next) => {
  try {
    const resumes = await Resume.find({ user: req.user._id }).sort({ updatedAt: -1 }).lean();
    const histories = await ResumeAnalysis.find({ user: req.user._id, resume: { $in: resumes.map((item) => item._id) } })
      .sort({ createdAt: -1 }).select('resume targetRole score createdAt').lean();
    const latestByResume = new Map();
    histories.forEach((item) => {
      const id = item.resume.toString();
      if (!latestByResume.has(id)) latestByResume.set(id, item);
    });
    res.json({
      resumes: resumes.map((item) => ({
        ...item,
        latestAnalysis: latestByResume.get(item._id.toString()) || null,
        sourceFile: item.sourceFile ? { name: item.sourceFile.name, mimeType: item.sourceFile.mimeType } : undefined,
      })),
    });
  } catch (err) { next(err); }
};

exports.createResume = async (req, res, next) => {
  try {
    const title = text(req.body.title, 120);
    if (!title) return res.status(400).json({ message: 'A resume title is required.' });
    const content = normalizeContent(req.body.content);
    const resume = await Resume.create({
      user: req.user._id,
      title,
      template: ['classic', 'modern'].includes(req.body.template) ? req.body.template : 'classic',
      content,
      extractedSkills: extractResumeSkills(resumeTextForSkillExtraction('', content)),
      status: 'draft',
    });
    res.status(201).json({ resume: safeResume(resume) });
  } catch (err) { next(err); }
};

exports.getResume = async (req, res, next) => {
  try {
    const resume = await findOwnedResume(req, req.params.resumeId);
    if (!resume) return res.status(404).json({ message: 'Resume not found.' });
    res.json({ resume: safeResume(resume) });
  } catch (err) { next(err); }
};

exports.updateResume = async (req, res, next) => {
  try {
    const resume = await findOwnedResume(req, req.params.resumeId);
    if (!resume) return res.status(404).json({ message: 'Resume not found.' });
    let changed = false;
    if (req.body.title !== undefined) {
      const title = text(req.body.title, 120);
      if (!title) return res.status(400).json({ message: 'A resume title is required.' });
      resume.title = title;
      changed = true;
    }
    if (req.body.template !== undefined) {
      if (!['classic', 'modern'].includes(req.body.template)) return res.status(400).json({ message: 'Choose a supported resume template.' });
      resume.template = req.body.template;
      changed = true;
    }
    if (req.body.content !== undefined) {
      resume.content = normalizeContent(req.body.content);
      resume.version += 1;
      resume.extractedSkills = extractResumeSkills(resumeTextForSkillExtraction(resume.rawText, resume.content));
      resume.confirmedSkills = [];
      resume.skillsConfirmedAt = null;
      resume.skillsConfirmedVersion = null;
      changed = true;
    }
    if (changed) resume.status = resume.sourceFile?.name ? 'uploaded' : 'draft';
    await resume.save();
    res.json({ resume: safeResume(resume) });
  } catch (err) { next(err); }
};

exports.deleteResume = async (req, res, next) => {
  try {
    const resume = await findOwnedResume(req, req.params.resumeId);
    if (!resume) return res.status(404).json({ message: 'Resume not found.' });
    await resume.deleteOne();
    res.json({ message: 'Resume deleted. Existing analysis reports are retained.' });
  } catch (err) { next(err); }
};

exports.uploadResume = [
  upload.single('resume'),
  async (req, res, next) => {
    try {
      if (!req.file) return res.status(400).json({ message: 'Choose a PDF or DOCX resume to upload.' });
      let extractedText;
      try {
        extractedText = await parseUpload(req.file);
      } catch (err) {
        if (err.statusCode) throw err;
        const error = new Error('Could not extract readable text from this file. Check that it is not scanned or password protected.');
        error.statusCode = 422;
        throw error;
      }
      if (!extractedText.trim()) {
        return res.status(422).json({ message: 'No readable text was found. Upload a text-based PDF or DOCX file.' });
      }
      const content = normalizeContent({});
      const rawText = extractedText.slice(0, 100000);
      const originalName = path.basename(req.file.originalname.replace(/\\/g, '/')).slice(0, 200);
      const resume = await Resume.create({
        user: req.user._id,
        title: text(req.body.title, 120) || path.basename(originalName, path.extname(originalName)),
        content,
        rawText,
        extractedSkills: extractResumeSkills(resumeTextForSkillExtraction(rawText, content)),
        sourceFile: {
          name: originalName,
          mimeType: req.file.mimetype,
          data: req.file.buffer,
        },
        status: 'uploaded',
      });
      res.status(201).json({ resume: safeResume(resume), extractedText: resume.rawText });
    } catch (err) { next(err); }
  },
];

exports.downloadOriginal = async (req, res, next) => {
  try {
    const resume = await findOwnedResume(req, req.params.resumeId, true);
    if (!resume || !resume.sourceFile?.data) return res.status(404).json({ message: 'Original resume file not found.' });
    const filename = (resume.sourceFile.name || 'resume').replace(/[^a-zA-Z0-9._-]/g, '_');
    res.set({
      'Content-Type': resume.sourceFile.mimeType,
      'Content-Disposition': `attachment; filename="${filename}"`,
      'Cache-Control': 'private, no-store',
      'X-Content-Type-Options': 'nosniff',
    });
    res.send(resume.sourceFile.data);
  } catch (err) { next(err); }
};

exports.exportPdf = async (req, res, next) => {
  try {
    const resume = await findOwnedResume(req, req.params.resumeId);
    if (!resume) return res.status(404).json({ message: 'Resume not found.' });
    const content = normalizeContent(resume.content);
    const pdf = await generateResumePdf(resume, content);
    res.set({
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename="${resume.title.replace(/[^a-z0-9_-]/gi, '_')}.pdf"`,
      'Cache-Control': 'private, no-store',
    });
    res.send(pdf);
  } catch (err) { next(err); }
};

exports.analyze = async (req, res, next) => {
  try {
    const resume = await findOwnedResume(req, req.params.resumeId);
    if (!resume) return res.status(404).json({ message: 'Resume not found.' });
    const targetRole = text(req.body.targetRole, 100);
    const roles = [
      'Frontend Developer', 'Backend Developer', 'Full Stack Developer',
      'Java Developer', 'Python Developer', 'Software Engineer', 'Data Analyst',
    ];
    if (!roles.includes(targetRole)) return res.status(400).json({ message: 'Choose a supported target job role.' });
    const [profile, latestAttempt] = await Promise.all([
      StudentProfile.findOne({ user: req.user._id }).lean(),
      AssessmentAttempt.findOne({ user: req.user._id, type: { $in: ['baseline', 'retake', 'final'] } })
        .sort({ createdAt: -1 }).lean(),
    ]);
    const result = await analyzeResume({ resume, targetRole, profile, latestAttempt });
    const analysis = await ResumeAnalysis.create({
      user: req.user._id,
      resume: resume._id,
      resumeTitle: resume.title,
      ...result,
    });
    resume.status = 'analyzed';
    await resume.save();
    res.status(201).json({ analysis });
  } catch (err) { next(err); }
};

exports.analysisHistory = async (req, res, next) => {
  try {
    const query = { user: req.user._id };
    if (req.query.resumeId) {
      if (!mongoose.isValidObjectId(req.query.resumeId)) return res.status(400).json({ message: 'Invalid resume id.' });
      query.resume = req.query.resumeId;
    }
    const analyses = await ResumeAnalysis.find(query).sort({ createdAt: -1 }).populate('resume', 'title').lean();
    res.json({ analyses });
  } catch (err) { next(err); }
};

exports.updateSuggestion = async (req, res, next) => {
  try {
    const { analysisId, suggestionId } = req.params;
    if (!mongoose.isValidObjectId(analysisId)) return res.status(400).json({ message: 'Invalid analysis id.' });
    if (!['accepted', 'rejected'].includes(req.body.decision)) return res.status(400).json({ message: 'Decision must be accepted or rejected.' });
    const analysis = await ResumeAnalysis.findOneAndUpdate(
      { _id: analysisId, user: req.user._id, 'suggestions.id': suggestionId },
      { $set: { 'suggestions.$.decision': req.body.decision } },
      { new: true, runValidators: true }
    );
    if (!analysis) return res.status(404).json({ message: 'Analysis or suggestion not found.' });
    res.json({ analysis });
  } catch (err) { next(err); }
};

exports.extractFileText = parseUpload;
exports.normalizeContent = normalizeContent;
