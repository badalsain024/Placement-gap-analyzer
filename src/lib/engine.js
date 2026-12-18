import { QUESTIONS, qById, LEVEL_KEY } from '../data/questions.js';
import { skillName, SUBTOPICS } from '../data/skills.js';
import { ROLES, roleById } from '../data/roles.js';
import { planFor, PRACTICE_BLOCKS } from '../data/roadmapTemplates.js';

/**
 * Pure analysis engine. Every function here takes data in and returns data out,
 * so each one can be swapped for a server call without touching any component.
 */

export const clamp = (n, lo = 0, hi = 100) => Math.max(lo, Math.min(hi, Math.round(n)));

/** Skills the student declared that the question bank can actually test. */
export function assessableSkills(skills) {
  return skills.filter((s) => QUESTIONS.some((q) => q.skill === s));
}

/** How many questions this student's assessment should contain. */
export function assessmentLength(skills) {
  const n = assessableSkills(skills).length;
  return Math.max(10, Math.min(14, n * 2));
}

/**
 * ADAPTIVE SELECTION.
 * Serves the least-covered skill next, at a difficulty driven by that skill's
 * running performance: correct answer raises the level, wrong answer lowers it.
 * Fully deterministic — the same answers always produce the same paper.
 */
export function pickNextQuestion(servedIds, answers, skills) {
  const pool = assessableSkills(skills);
  if (!pool.length) return null;

  const served = servedIds.map(qById).filter(Boolean);
  const countFor = (s) => served.filter((q) => q.skill === s).length;
  const minCount = Math.min(...pool.map(countFor));
  const skill = pool.find((s) => countFor(s) === minCount);

  let level = 1;
  served
    .filter((q) => q.skill === skill)
    .forEach((q) => {
      const given = answers[q.id];
      if (given === undefined) return;
      level = given === q.a ? Math.min(3, level + 1) : Math.max(1, level - 1);
    });

  const unused = QUESTIONS.filter((q) => q.skill === skill && !servedIds.includes(q.id));
  if (!unused.length) {
    const other = QUESTIONS.filter((q) => pool.includes(q.skill) && !servedIds.includes(q.id));
    return other.length ? other[0].id : null;
  }

  for (const lv of [level, level + 1, level - 1, level + 2, level - 2]) {
    const hit = unused.find((q) => q.level === lv);
    if (hit) return hit.id;
  }
  return unused[0].id;
}

/**
 * SCORING. Difficulty-weighted: an advanced question is worth 3x a beginner one.
 * Returns the attempt object that every later screen reads from.
 */
export function scoreAttempt(servedIds, answers) {
  const rows = servedIds.map(qById).filter(Boolean);
  const bySkill = {};
  const byLevel = { basic: [0, 0], intermediate: [0, 0], advanced: [0, 0] };
  const byTopic = {};
  let earned = 0;
  let total = 0;
  let correct = 0;

  rows.forEach((q) => {
    const w = q.level;
    const ok = answers[q.id] === q.a;
    earned += ok ? w : 0;
    total += w;
    correct += ok ? 1 : 0;

    bySkill[q.skill] = bySkill[q.skill] || [0, 0];
    bySkill[q.skill][0] += ok ? w : 0;
    bySkill[q.skill][1] += w;

    const lk = LEVEL_KEY[q.level];
    byLevel[lk][0] += ok ? 1 : 0;
    byLevel[lk][1] += 1;

    const tk = q.skill + '::' + q.topic;
    byTopic[tk] = byTopic[tk] || [0, 0];
    byTopic[tk][0] += ok ? w : 0;
    byTopic[tk][1] += w;
  });

  const skills = {};
  Object.entries(bySkill).forEach(([k, [e, t]]) => {
    skills[k] = clamp((e / t) * 100);
  });

  const difficulty = {};
  Object.entries(byLevel).forEach(([k, [c, t]]) => {
    difficulty[k] = t ? clamp((c / t) * 100) : null;
  });

  const topics = {};
  Object.entries(byTopic).forEach(([k, [e, t]]) => {
    topics[k] = clamp((e / t) * 100);
  });

  return {
    id: 'a' + Date.now(),
    date: new Date().toISOString(),
    overall: total ? clamp((earned / total) * 100) : 0,
    correct,
    incorrect: rows.length - correct,
    questions: rows.length,
    skills,
    difficulty,
    topics,
    answers: rows.map((q) => ({
      id: q.id,
      given: answers[q.id],
      correct: q.a,
      ok: answers[q.id] === q.a,
    })),
  };
}

/**
 * Sub-topic view of one skill: topics the assessment measured, plus the rest of
 * the subject estimated from a fixed difficulty curve (flagged as estimated).
 */
export function subtopicBreakdown(skillId, attempt) {
  const base = attempt.skills[skillId];
  if (base === undefined) return [];

  const measured = Object.entries(attempt.topics)
    .filter(([k]) => k.startsWith(skillId + '::'))
    .map(([k, v]) => ({ name: k.split('::')[1], value: v, measured: true }));

  const estimated = (SUBTOPICS[skillId] || []).map(([name, off]) => ({
    name,
    value: clamp(base + off, 5, 98),
    measured: false,
  }));

  const seen = new Set(measured.map((m) => m.name.toLowerCase()));
  return [...measured, ...estimated.filter((e) => !seen.has(e.name.toLowerCase()))].slice(0, 7);
}

/** Skill-by-skill comparison of measured score against the target role's bar. */
export function gapAnalysis(attempt, roleId, declaredSkills) {
  const role = roleById(roleId);
  const ids = Array.from(new Set([...Object.keys(role.req), ...Object.keys(attempt.skills)]));

  return ids
    .map((id) => {
      const required = role.req[id] ?? 55;
      const score = attempt.skills[id];
      const assessed = score !== undefined;
      const gap = assessed ? Math.max(0, required - score) : null;

      let status = 'Not assessed';
      if (assessed) {
        status = score >= required ? 'Strong' : required - score <= 15 ? 'Close to target' : 'Needs improvement';
      }

      return {
        id,
        name: skillName(id),
        declared: declaredSkills.includes(id),
        score: assessed ? score : null,
        required,
        gap,
        assessed,
        status,
        inRole: role.req[id] !== undefined,
      };
    })
    .sort((a, b) => (b.gap ?? -1) - (a.gap ?? -1));
}

/** Coverage of one role's requirements. Not a hiring prediction. */
export function roleMatch(attempt, roleId) {
  const role = roleById(roleId);
  const parts = Object.entries(role.req).map(([id, req]) => {
    const score = attempt.skills[id];
    const ratio = score === undefined ? 0 : Math.min(1, score / req);
    return { id, name: skillName(id), req, score: score ?? null, ratio, met: score !== undefined && score >= req };
  });
  const match = clamp((parts.reduce((s, p) => s + p.ratio, 0) / parts.length) * 100);
  return { role, match, parts };
}

/** Every role, ranked by match. Used by the job matching page. */
export function allRoleMatches(attempt) {
  return ROLES.map((r) => roleMatch(attempt, r.id)).sort((a, b) => b.match - a.match);
}

export function companyMatch(attempt, profile, company) {
  const parts = Object.entries(company.skills).map(([id, req]) => {
    const score = attempt.skills[id];
    return {
      id,
      name: skillName(id),
      req,
      score: score ?? null,
      ratio: score === undefined ? 0 : Math.min(1, score / req),
      met: score !== undefined && score >= req,
    };
  });

  const match = clamp((parts.reduce((s, p) => s + p.ratio, 0) / parts.length) * 100);
  const cgpa = parseFloat(profile.cgpa || '0');
  const backlogs = parseInt(profile.backlogs || '0', 10);
  const cgpaOk = cgpa >= company.minCGPA;
  const backlogOk = backlogs <= company.maxBacklogs;

  return { ...company, match, parts, eligible: cgpaOk && backlogOk, cgpaOk, backlogOk };
}

/**
 * ROADMAP GENERATION.
 * Focus = the three largest gaps against the target role. Daily minutes are
 * split in proportion to gap size, so the weakest skill gets the longest block.
 */
export function buildRoadmap(attempt, profile, declaredSkills) {
  const all = gapAnalysis(attempt, profile.role, declaredSkills);
  const gaps = all.filter((g) => g.inRole && g.assessed && g.gap > 0).slice(0, 3);
  const focus = gaps.length ? gaps : all.filter((g) => g.inRole).slice(0, 2);

  const daily = Math.max(45, parseInt(profile.studyMinutes, 10) || 120);
  const weights = focus.map((g) => Math.max(10, g.gap ?? 15));
  const wsum = weights.reduce((a, b) => a + b, 0);
  const practiceMin = Math.max(15, Math.round((daily * 0.2) / 5) * 5);
  const studyMin = daily - practiceMin;

  const weeks = [1, 2, 3, 4].map((w) => {
    const tasks = focus.map((g, i) => {
      const stage = planFor(g.id)[w - 1];
      const minutes = Math.max(20, Math.round((studyMin * (weights[i] / wsum)) / 5) * 5);
      return {
        id: `w${w}-${g.id}`,
        week: w,
        skill: g.id,
        skillName: g.name,
        title: stage.title,
        topics: stage.topics,
        minutes,
        difficulty: stage.difficulty,
        desc:
          `Assessment score ${g.score}% against a ${g.required}% target for ${roleById(profile.role).name}. ` +
          `This block closes ${Math.min(g.gap, Math.round((g.gap / 4) * w))}% of the gap by the end of week ${w}.`,
      };
    });

    const extra = PRACTICE_BLOCKS[w - 1];
    tasks.push({
      id: `w${w}-practice`,
      week: w,
      skill: 'practice',
      skillName: 'Practice',
      title: extra.title,
      topics: extra.topics,
      minutes: practiceMin,
      difficulty: extra.difficulty,
      desc: 'Applied practice keeps the week\u2019s learning retrievable under time pressure.',
    });

    return { week: w, focus: focus.map((f) => f.name), tasks };
  });

  return {
    createdAt: new Date().toISOString(),
    roleId: profile.role,
    attemptId: attempt.id,
    dailyMinutes: daily,
    weeks,
  };
}

/** Projected score from completed roadmap work — never presented as measured. */
export function projectedScores(attempt, roadmap, doneTasks) {
  if (!roadmap) return {};
  const bySkill = {};

  roadmap.weeks.forEach((w) =>
    w.tasks.forEach((t) => {
      if (t.skill === 'practice') return;
      bySkill[t.skill] = bySkill[t.skill] || { total: 0, done: 0 };
      bySkill[t.skill].total += 1;
      if (doneTasks[t.id]) bySkill[t.skill].done += 1;
    })
  );

  const role = roleById(roadmap.roleId);
  const out = {};
  Object.entries(bySkill).forEach(([id, v]) => {
    const base = attempt.skills[id];
    if (base === undefined) return;
    const target = role.req[id] ?? 70;
    const gap = Math.max(0, target - base);
    out[id] = clamp(base + gap * 0.8 * (v.done / Math.max(1, v.total)));
  });
  return out;
}

/**
 * AI NARRATIVE. Rule-based for the prototype — every sentence is derived from a
 * number that also appears on screen, so nothing is unverifiable.
 * Swap for POST /api/ai/analyse to use a real model.
 */
export function aiNarrative(attempt, profile, declared) {
  const role = roleById(profile.role);
  const gaps = gapAnalysis(attempt, profile.role, declared);

  const strong = gaps.filter((g) => g.assessed && g.status === 'Strong').map((g) => g.name);
  const weak = gaps.filter((g) => g.assessed && g.status === 'Needs improvement').map((g) => g.name);
  const close = gaps.filter((g) => g.assessed && g.status === 'Close to target').map((g) => g.name);
  const missing = gaps.filter((g) => g.inRole && !g.assessed).map((g) => g.name);
  const overstated = gaps.filter((g) => g.declared && g.assessed && g.score < 50).map((g) => g.name);

  const list = (a) => (a.length > 1 ? a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1] : a[0] || '');
  const lines = [];

  lines.push(
    strong.length
      ? `Against the ${role.name} benchmark, ${list(strong)} ${strong.length > 1 ? 'are' : 'is'} already at or above the level employers screen for.`
      : `No skill has reached the ${role.name} benchmark yet, so the plan below starts from fundamentals rather than interview practice.`
  );

  if (weak.length) {
    lines.push(
      `The clearest blockers are ${list(weak)} — each sits more than 15 points below the requirement for this role, which is where interview rejections usually originate.`
    );
  }
  if (close.length) {
    lines.push(
      `${list(close)} ${close.length > 1 ? 'are' : 'is'} within striking distance; short focused revision should be enough there.`
    );
  }
  if (missing.length) {
    lines.push(
      `${list(missing)} appear${missing.length > 1 ? '' : 's'} in the ${role.name} requirement set but ${missing.length > 1 ? 'were' : 'was'} not covered by this assessment. Add ${missing.length > 1 ? 'them' : 'it'} to your profile and re-assess for a complete picture.`
    );
  }
  if (overstated.length) {
    lines.push(
      `You listed ${list(overstated)} as known, but the assessment placed ${overstated.length > 1 ? 'them' : 'it'} below 50%. Treating self-declared skill as evidence is the single most common cause of failed technical screens.`
    );
  }

  const d = attempt.difficulty;
  if (d.advanced !== null && d.basic !== null) {
    if (d.basic >= 70 && d.advanced < 50) {
      lines.push(
        `Difficulty analysis shows a clean split: ${d.basic}% on beginner questions against ${d.advanced}% on advanced ones. The concepts are there; depth and application under pressure are not yet.`
      );
    } else if (d.basic < 60) {
      lines.push(
        `Beginner-level accuracy is ${d.basic}%, so the priority is consolidating fundamentals before attempting advanced problem sets.`
      );
    }
  }

  return lines;
}
