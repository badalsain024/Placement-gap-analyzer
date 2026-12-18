const OpenAI = require('openai');
const { ROLES } = require('../data/roles');

const SKILL_ALIASES = {
  javascript: ['javascript', 'js'],
  nodejs: ['node.js', 'nodejs', 'node js'],
  mongodb: ['mongodb', 'mongo db'],
  dsa: ['dsa', 'data structures', 'algorithms'],
  os: ['operating systems', 'operating system'],
  cn: ['computer networks', 'networking'],
  html: ['html', 'html5'],
  css: ['css', 'css3'],
  sql: ['sql'],
  java: ['java'],
  python: ['python'],
  react: ['react', 'react.js', 'reactjs'],
  express: ['express', 'express.js'],
  git: ['git', 'github'],
  dbms: ['dbms', 'database management'],
};

const SKILL_LABELS = {
  javascript: 'JavaScript', nodejs: 'Node.js', mongodb: 'MongoDB', dsa: 'Data Structures and Algorithms',
  os: 'Operating Systems', cn: 'Computer Networks', html: 'HTML', css: 'CSS', sql: 'SQL',
  java: 'Java', python: 'Python', react: 'React', express: 'Express', git: 'Git', dbms: 'DBMS',
  aptitude: 'Aptitude', communication: 'Communication',
};

const RESUME_ROLE_REQUIREMENTS = {
  'Frontend Developer': ['html', 'css', 'javascript', 'react', 'git', 'dsa'],
  'Backend Developer': ['nodejs', 'express', 'sql', 'mongodb', 'dsa', 'dbms', 'os'],
  'Full Stack Developer': ['javascript', 'react', 'nodejs', 'express', 'mongodb', 'sql', 'dsa', 'git'],
  'Java Developer': ['java', 'dsa', 'dbms', 'sql', 'os', 'git'],
  'Python Developer': ['python', 'dsa', 'sql', 'dbms', 'git'],
  'Software Engineer': ['dsa', 'javascript', 'python', 'java', 'sql', 'git'],
  'Data Analyst': ['sql', 'python', 'dbms', 'aptitude', 'communication', 'dsa'],
};

let openai = null;
if (process.env.OPENAI_API_KEY && !process.env.OPENAI_API_KEY.startsWith('sk-your')) {
  openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
}

function cleanText(value) {
  return typeof value === 'string' ? value.trim() : '';
}

function listText(value) {
  return Array.isArray(value) ? value.map(cleanText).filter(Boolean) : [];
}

function contentToText(content = {}) {
  const personal = content.personal || {};
  const rows = [
    personal.fullName, personal.email, personal.phone, personal.location,
    personal.linkedin, personal.github, personal.portfolio, content.summary,
    ...listText(content.skills),
  ];
  const sections = [
    ['Education', content.education, ['degree', 'institution', 'year', 'details']],
    ['Projects', content.projects, ['name', 'technologies', 'description', 'link']],
    ['Experience', content.experience, ['title', 'company', 'duration', 'description']],
    ['Certifications', content.certifications, ['name', 'issuer', 'year']],
  ];
  for (const [label, items, fields] of sections) {
    if (!Array.isArray(items) || !items.length) continue;
    rows.push(label);
    for (const item of items) rows.push(...fields.map((field) => item?.[field]));
  }
  rows.push(...listText(content.achievements), ...listText(content.languages));
  return rows.map(cleanText).filter(Boolean).join('\n');
}

function hasTerm(text, term) {
  const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\s+/g, '\\s+');
  return new RegExp(`(^|[^a-z0-9+#.])${escaped}($|[^a-z0-9+#.])`, 'i').test(text);
}

function analyzeSections(text, content) {
  const personal = content.personal || {};
  const projects = Array.isArray(content.projects) ? content.projects : [];
  const education = Array.isArray(content.education) ? content.education : [];
  const experience = Array.isArray(content.experience) ? content.experience : [];
  const certifications = Array.isArray(content.certifications) ? content.certifications : [];
  const sections = [
    { key: 'contact', label: 'Contact information', weight: 10, present: Boolean(personal.email || hasTerm(text, '@')) && Boolean(personal.fullName || personal.phone || hasTerm(text, 'phone')) },
    { key: 'summary', label: 'Professional summary', weight: 15, present: cleanText(content.summary).length >= 40 || /professional summary|career objective/i.test(text) },
    { key: 'skills', label: 'Technical skills', weight: 20, present: listText(content.skills).length >= 3 || /technical skills|skills/i.test(text) },
    { key: 'education', label: 'Education', weight: 10, present: education.length > 0 || /education|university|college|bachelor|master|b\.?tech|b\.?sc|m\.?ca/i.test(text) },
    { key: 'projects', label: 'Projects', weight: 15, present: projects.length > 0 || /projects/i.test(text) },
    { key: 'experience', label: 'Experience', weight: 15, present: experience.length > 0 || /experience|internship|employment/i.test(text) },
    { key: 'certifications', label: 'Certifications', weight: 5, present: certifications.length > 0 || /certifications|certificates/i.test(text) },
    { key: 'formatting', label: 'Formatting and readability', weight: 10, present: text.length >= 250 && (text.split(/\n/).length >= 5 || /[•*-]\s/.test(text)) },
  ];
  return sections.map((section) => ({
    key: section.key,
    name: section.label,
    weight: section.weight,
    score: section.present ? section.weight : 0,
    feedback: section.present ? 'Information detected.' : `Add a clear ${section.label.toLowerCase()} section if applicable.`,
  }));
}

function skillComparison(text, role, declaredSkills, latestAttempt, profileSkills = []) {
  const assessed = latestAttempt?.skills instanceof Map
    ? Object.fromEntries(latestAttempt.skills)
    : (latestAttempt?.skills || {});
  const requiredSkills = RESUME_ROLE_REQUIREMENTS[role] || [];
  const inResume = (id) => {
    const aliases = SKILL_ALIASES[id] || [SKILL_LABELS[id] || id];
    return aliases.some((alias) => hasTerm(text, alias)) ||
      declaredSkills.some((skill) => skill.toLowerCase() === id.toLowerCase());
  };
  const mentioned = requiredSkills.filter(inResume);
  const notMentioned = requiredSkills.filter((id) => !inResume(id));
  const declaredButNotAssessed = mentioned.filter((id) => assessed[id] === undefined || assessed[id] === null);
  const assessedButNotMentioned = notMentioned.filter((id) => assessed[id] !== undefined && assessed[id] !== null);
  const notMentionedOrAssessed = notMentioned.filter((id) => assessed[id] === undefined || assessed[id] === null);
  return {
    resumeSkills: mentioned.map((id) => ({ id, name: SKILL_LABELS[id] || id })),
    profileDeclaredSkills: listText(profileSkills).map((id) => ({ id, name: SKILL_LABELS[id] || id })),
    assessedSkills: Object.entries(assessed).map(([id, score]) => ({ id, name: SKILL_LABELS[id] || id, score })),
    declaredButNotAssessed: declaredButNotAssessed.map((id) => ({ id, name: SKILL_LABELS[id] || id })),
    assessedButNotMentioned: assessedButNotMentioned.map((id) => ({ id, name: SKILL_LABELS[id] || id, score: assessed[id] })),
    notMentionedOrAssessed: notMentionedOrAssessed.map((id) => ({ id, name: SKILL_LABELS[id] || id })),
  };
}

function fallbackSuggestions(sections, content) {
  const suggestions = [];
  for (const section of sections.filter((item) => !item.score)) {
    suggestions.push({
      id: `suggest-${section.key}`,
      section: section.key,
      issue: `${section.name} is missing or unclear.`,
      suggestion: `Add a concise ${section.name.toLowerCase()} section if it applies to your experience.`,
      proposedText: '',
    });
  }
  (Array.isArray(content.projects) ? content.projects : []).forEach((project, index) => {
    const description = cleanText(project.description);
    if (project.name && description && description.length < 60) {
      suggestions.push({
        id: `suggest-project-${index}`,
        section: 'projects',
        issue: `The description for "${cleanText(project.name)}" is brief.`,
        suggestion: 'Expand it with your specific contribution, technologies actually used, and a verifiable outcome. Do not add unsupported metrics.',
        proposedText: '',
      });
    }
  });
  return suggestions.slice(0, 10);
}

function parseAiSuggestions(value) {
  if (!Array.isArray(value)) return [];
  return value.slice(0, 8).map((item, index) => ({
    id: `suggest-ai-${index}`,
    section: cleanText(item.section) || 'general',
    issue: cleanText(item.issue),
    suggestion: cleanText(item.suggestion),
    proposedText: cleanText(item.proposedText),
  })).filter((item) => item.issue && item.suggestion);
}

async function getAiSuggestions(text, targetRole, fallback) {
  if (!openai) return { suggestions: fallback, aiGenerated: false };
  try {
    const completion = await openai.chat.completions.create({
      model: 'gpt-3.5-turbo',
      messages: [{
        role: 'user',
        content: `Review this student's resume for the ${targetRole} role. Return JSON with a "suggestions" array of at most 8 objects, each having "section", "issue", "suggestion", and "proposedText".
Rules: Only use facts explicitly present in the resume. Never invent or add metrics, skills, projects, qualifications, employers, dates, or achievements. Do not advise claiming a skill unless the resume shows evidence of it; missing skills may be described only as topics to learn. Keep proposedText empty unless it is a faithful rewrite that preserves every factual claim in the source. When evidence is insufficient, make proposedText empty and ask the student for specifics. Return actionable suggestions only.
Resume:
${text.slice(0, 12000)}`,
      }],
      max_tokens: 1000,
      temperature: 0.2,
      response_format: { type: 'json_object' },
    });
    const parsed = JSON.parse(completion.choices[0]?.message?.content || '{}');
    const suggestions = parseAiSuggestions(parsed.suggestions);
    return { suggestions: suggestions.length ? suggestions : fallback, aiGenerated: suggestions.length > 0 };
  } catch (err) {
    console.error('OpenAI resume analysis error, using rule-based fallback:', err.message);
    return { suggestions: fallback, aiGenerated: false };
  }
}

async function analyzeResume({ resume, targetRole, profile, latestAttempt }) {
  const content = resume.content || {};
  const text = [cleanText(resume.rawText), contentToText(content)].filter(Boolean).join('\n');
  const sections = analyzeSections(text, content);
  const score = sections.reduce((total, section) => total + section.score, 0);
  const roleDefinition = ROLES.find((item) => item.name === targetRole) || ROLES.find((item) => item.id === targetRole);
  const role = roleDefinition?.name || cleanText(targetRole);
  const keywords = RESUME_ROLE_REQUIREMENTS[role] || [];
  const missingKeywords = keywords
    .filter((id) => !(SKILL_ALIASES[id] || [SKILL_LABELS[id] || id]).some((alias) => hasTerm(text, alias)))
    .map((id) => SKILL_LABELS[id] || id);
  const comparison = skillComparison(text, role, listText(content.skills), latestAttempt, profile?.skills || []);
  const strengths = sections.filter((section) => section.score > 0).sort((a, b) => b.weight - a.weight)
    .slice(0, 3).map((section) => `${section.name} is present.`);
  const weaknesses = sections.filter((section) => !section.score).map((section) => section.feedback);
  if (missingKeywords.length) weaknesses.push(`Role-related terms not found in the resume: ${missingKeywords.join(', ')}. Add only those you can substantiate; otherwise treat them as learning topics.`);

  const fallback = fallbackSuggestions(sections, content);
  const ai = await getAiSuggestions(text, role, fallback);
  return {
    targetRole: role,
    score,
    sections,
    strengths,
    weaknesses,
    missingKeywords,
    skillComparison: comparison,
    suggestions: ai.suggestions,
    scoreMethod: 'Eight transparent checks are weighted to 100 points: contact 10, summary 15, technical skills 20, education 10, projects 15, experience 15, certifications 5, formatting/readability 10. Each section earns its listed weight when relevant information is detected; otherwise it earns zero. This is a resume completeness/readability guide, not a company ATS score.',
    aiGenerated: ai.aiGenerated,
  };
}

module.exports = { analyzeResume, contentToText, analyzeSections, skillComparison };
