/**
 * Backend scoring engine v2.
 * Works with new Question model (ObjectId-based) and 3-level difficulty (Easy/Medium/Hard).
 * Also keeps legacy support for old bank-id based attempts.
 */
const { QUESTIONS, LEVEL_KEY } = require('../data/questions');
const { ROLES } = require('../data/roles');

const SKILL_NAMES = {
  java: 'Java', python: 'Python', c: 'C / C++', javascript: 'JavaScript',
  html: 'HTML', css: 'CSS', react: 'React', nodejs: 'Node.js',
  express: 'Express', mongodb: 'MongoDB', dsa: 'DSA', dbms: 'DBMS',
  os: 'Operating Systems', cn: 'Computer Networks', sql: 'SQL',
  git: 'Git', aptitude: 'Aptitude', communication: 'Communication',
};

const DIFF_WEIGHT = { Easy: 1, Medium: 2, Hard: 3 };

const clamp  = (n, lo = 0, hi = 100) => Math.max(lo, Math.min(hi, Math.round(n)));
const roleById = (id) => ROLES.find((r) => r.id === id) || ROLES[1];
const skillName = (id) => SKILL_NAMES[id] || id;

// Legacy bank lookup
const qById = (id) => QUESTIONS.find((q) => q.id === id);

function assessableSkills(skills) {
  return skills.filter((s) => QUESTIONS.some((q) => q.skill === s));
}

/**
 * Score an attempt given an array of question documents and answers map.
 * answers: { [questionId]: selectedOptionIndex }
 * questions: array of Question documents (with correctAnswer)
 */
function scoreAttemptV2(questions, answers) {
  const bySkill = {}, byDiff = { Easy: [0, 0], Medium: [0, 0], Hard: [0, 0] }, byTopic = {};
  let earned = 0, total = 0, correct = 0;

  const answerRows = questions.map((q) => {
    const qid    = q._id.toString();
    const given  = answers[qid] !== undefined ? answers[qid] : null;
    const ok     = given !== null && given === q.correctAnswer;
    const weight = DIFF_WEIGHT[q.difficulty] || 1;

    earned += ok ? weight : 0;
    total  += weight;
    correct += ok ? 1 : 0;

    bySkill[q.skill] = bySkill[q.skill] || [0, 0];
    bySkill[q.skill][0] += ok ? weight : 0;
    bySkill[q.skill][1] += weight;

    const dk = q.difficulty;
    byDiff[dk][0] += ok ? 1 : 0;
    byDiff[dk][1] += 1;

    const tk = q.skill + '::' + q.topic;
    byTopic[tk] = byTopic[tk] || [0, 0];
    byTopic[tk][0] += ok ? weight : 0;
    byTopic[tk][1] += weight;

    return {
      questionId:  q._id,
      legacyId:    q.bankId || '',
      given,
      correct:     q.correctAnswer,
      ok,
      skill:       q.skill,
      topic:       q.topic,
      difficulty:  q.difficulty,
      explanation: q.explanation || '',
    };
  });

  const skills = {};
  Object.entries(bySkill).forEach(([k, [e, t]]) => { skills[k] = clamp((e / t) * 100); });

  const difficulty = {};
  Object.entries(byDiff).forEach(([k, [c, t]]) => { difficulty[k] = t ? clamp((c / t) * 100) : null; });
  // Legacy aliases
  difficulty.basic        = difficulty.Easy;
  difficulty.intermediate = difficulty.Medium;
  difficulty.advanced     = difficulty.Hard;

  const topics = {};
  Object.entries(byTopic).forEach(([k, [e, t]]) => { topics[k] = clamp((e / t) * 100); });

  return {
    overall:   total ? clamp((earned / total) * 100) : 0,
    correct,
    incorrect: questions.length - correct,
    questions: questions.length,
    skills,
    difficulty,
    topics,
    answers:   answerRows,
  };
}

// Legacy scorer kept for backward compat (old bank-id based attempts)
function scoreAttempt(servedIds, answers) {
  const rows = servedIds.map(qById).filter(Boolean);
  const bySkill = {}, byLevel = { basic: [0,0], intermediate: [0,0], advanced: [0,0] }, byTopic = {};
  let earned = 0, total = 0, correct = 0;

  rows.forEach((q) => {
    const w  = q.level;
    const ok = answers[q.id] === q.a;
    earned += ok ? w : 0; total += w; correct += ok ? 1 : 0;
    bySkill[q.skill] = bySkill[q.skill] || [0, 0];
    bySkill[q.skill][0] += ok ? w : 0; bySkill[q.skill][1] += w;
    const lk = LEVEL_KEY[q.level];
    byLevel[lk][0] += ok ? 1 : 0; byLevel[lk][1] += 1;
    const tk = q.skill + '::' + q.topic;
    byTopic[tk] = byTopic[tk] || [0, 0];
    byTopic[tk][0] += ok ? w : 0; byTopic[tk][1] += w;
  });

  const skills = {};
  Object.entries(bySkill).forEach(([k, [e, t]]) => { skills[k] = clamp((e / t) * 100); });
  const difficulty = {};
  Object.entries(byLevel).forEach(([k, [c, t]]) => { difficulty[k] = t ? clamp((c / t) * 100) : null; });
  const topics = {};
  Object.entries(byTopic).forEach(([k, [e, t]]) => { topics[k] = clamp((e / t) * 100); });

  return {
    overall: total ? clamp((earned / total) * 100) : 0,
    correct, incorrect: rows.length - correct, questions: rows.length,
    skills, difficulty, topics,
    answers: rows.map((q) => ({
      questionId: q.id, given: answers[q.id] ?? null, correct: q.a, ok: answers[q.id] === q.a,
    })),
  };
}

function gapAnalysis(attempt, roleId, declaredSkills) {
  const role = roleById(roleId);
  const skillsObj = attempt.skills instanceof Map
    ? Object.fromEntries(attempt.skills)
    : (attempt.skills || {});

  const ids = Array.from(new Set([...Object.keys(role.req), ...Object.keys(skillsObj)]));

  return ids.map((id) => {
    const required = role.req[id] ?? 55;
    const score    = skillsObj[id];
    const assessed = score !== undefined && score !== null;
    const gap      = assessed ? Math.max(0, required - score) : null;
    let status = 'Not assessed';
    if (assessed) {
      status = score >= required ? 'Strong' : required - score <= 15 ? 'Close to target' : 'Needs improvement';
    }
    return {
      id, name: skillName(id),
      declared: declaredSkills.includes(id),
      score: assessed ? score : null,
      required, gap, assessed, status,
      inRole: role.req[id] !== undefined,
    };
  }).sort((a, b) => (b.gap ?? -1) - (a.gap ?? -1));
}

function aiNarrative(attempt, profile, declared) {
  const role = roleById(profile.role);
  const gaps = gapAnalysis(attempt, profile.role, declared);

  const strong    = gaps.filter((g) => g.assessed && g.status === 'Strong').map((g) => g.name);
  const weak      = gaps.filter((g) => g.assessed && g.status === 'Needs improvement').map((g) => g.name);
  const close     = gaps.filter((g) => g.assessed && g.status === 'Close to target').map((g) => g.name);
  const missing   = gaps.filter((g) => g.inRole && !g.assessed).map((g) => g.name);
  const overstated= gaps.filter((g) => g.declared && g.assessed && g.score < 50).map((g) => g.name);

  const list = (a) => a.length > 1 ? a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1] : a[0] || '';
  const lines = [];

  lines.push(
    strong.length
      ? `Against the ${role.name} benchmark, ${list(strong)} ${strong.length > 1 ? 'are' : 'is'} already at or above the level employers screen for.`
      : `No skill has reached the ${role.name} benchmark yet, so the plan below starts from fundamentals rather than interview practice.`
  );
  if (weak.length)       lines.push(`The clearest blockers are ${list(weak)} — each sits more than 15 points below the requirement for this role.`);
  if (close.length)      lines.push(`${list(close)} ${close.length > 1 ? 'are' : 'is'} within striking distance; short focused revision should be enough there.`);
  if (missing.length)    lines.push(`${list(missing)} appear${missing.length > 1 ? '' : 's'} in the ${role.name} requirement set but were not covered by this assessment.`);
  if (overstated.length) lines.push(`You listed ${list(overstated)} as known, but the assessment placed ${overstated.length > 1 ? 'them' : 'it'} below 50%.`);

  const d = attempt.difficulty || {};
  const adv = d.advanced ?? d.Hard;
  const bas = d.basic ?? d.Easy;
  if (adv !== null && adv !== undefined && bas !== null && bas !== undefined) {
    if (bas >= 70 && adv < 50)
      lines.push(`Difficulty analysis shows a clean split: ${bas}% on easy questions against ${adv}% on hard ones.`);
    else if (bas < 60)
      lines.push(`Easy-level accuracy is ${bas}%, so the priority is consolidating fundamentals before attempting hard problem sets.`);
  }
  return lines;
}

module.exports = {
  clamp, qById, roleById, skillName,
  assessableSkills,
  scoreAttempt,       // legacy
  scoreAttemptV2,     // new
  gapAnalysis,
  aiNarrative,
  // kept for legacy callers
  assessmentLength: (skills) => Math.max(10, Math.min(14, assessableSkills(skills).length * 2)),
  pickNextQuestion: () => null,
  LEVEL_KEY,
};
