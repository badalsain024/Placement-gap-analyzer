const OpenAI = require('openai');
const { aiNarrative, gapAnalysis, roleById, skillName } = require('../utils/engine');
const { planFor, PRACTICE_BLOCKS } = require('../data/roadmapTemplates');

let openai = null;
if (process.env.OPENAI_API_KEY && !process.env.OPENAI_API_KEY.startsWith('sk-your')) {
  openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
}

// ── AI Skill Analysis ─────────────────────────────────────────────────────────
async function generateAnalysis(attempt, profile, declaredSkills) {
  const gaps  = gapAnalysis(attempt, profile.role, declaredSkills);
  const role  = roleById(profile.role);
  const strong = gaps.filter((g) => g.assessed && g.status === 'Strong');
  const weak   = gaps.filter((g) => g.assessed && g.status === 'Needs improvement');
  const close  = gaps.filter((g) => g.assessed && g.status === 'Close to target');

  if (!openai) {
    return { narrative: aiNarrative(attempt, profile, declaredSkills), strong, weak, close, gaps, aiGenerated: false };
  }

  try {
    const skillLines = gaps
      .filter((g) => g.assessed)
      .map((g) => `- ${g.name}: scored ${g.score}% (required ${g.required}%, gap: ${g.gap ?? 0}%)`)
      .join('\n');

    const prompt = `You are an expert placement counselor analyzing a student's technical assessment.

Target Role: ${role.name}
Overall Score: ${attempt.overall}%
Correct: ${attempt.correct}/${attempt.questions}

Skill Scores vs Required:
${skillLines}

Difficulty Performance:
- Beginner: ${attempt.difficulty?.basic ?? 'N/A'}%
- Intermediate: ${attempt.difficulty?.intermediate ?? 'N/A'}%
- Advanced: ${attempt.difficulty?.advanced ?? 'N/A'}%

Self-declared skills: ${declaredSkills.map(skillName).join(', ')}

Write 4-5 concise, honest sentences covering:
1. Which skills are strong (at or above target)
2. Which skills are the biggest blockers
3. The difficulty level pattern observed
4. One specific, actionable recommendation

Be direct and data-driven. Only use the numbers provided above.`;

    const completion = await openai.chat.completions.create({
      model: 'gpt-3.5-turbo',
      messages: [{ role: 'user', content: prompt }],
      max_tokens: 450,
      temperature: 0.6,
    });

    const text = completion.choices[0]?.message?.content || '';
    const narrative = text.split('\n').filter((l) => l.trim().length > 10);
    return { narrative, strong, weak, close, gaps, aiGenerated: true };
  } catch (err) {
    console.error('OpenAI error, using rule-based fallback:', err.message);
    return { narrative: aiNarrative(attempt, profile, declaredSkills), strong, weak, close, gaps, aiGenerated: false };
  }
}

// ── Roadmap Generation ────────────────────────────────────────────────────────
async function generateRoadmap(attempt, profile, declaredSkills) {
  const { gapAnalysis: ga, roleById: rb, clamp } = require('../utils/engine');

  const role   = rb(profile.role);
  const all    = ga(attempt, profile.role, declaredSkills);
  const gaps   = all.filter((g) => g.inRole && g.assessed && g.gap > 0).slice(0, 3);
  const focus  = gaps.length ? gaps : all.filter((g) => g.inRole).slice(0, 2);

  const daily      = Math.max(45, parseInt(profile.studyMinutes, 10) || 120);
  const weights    = focus.map((g) => Math.max(10, g.gap ?? 15));
  const wsum       = weights.reduce((a, b) => a + b, 0);
  const practiceMin= Math.max(15, Math.round((daily * 0.2) / 5) * 5);
  const studyMin   = daily - practiceMin;

  const weeks = [1, 2, 3, 4].map((w) => {
    const tasks = focus.map((g, i) => {
      const stage   = planFor(g.id)[w - 1];
      const minutes = Math.max(20, Math.round((studyMin * (weights[i] / wsum)) / 5) * 5);
      return {
        id:        `w${w}-${g.id}`,
        week:      w,
        skill:     g.id,
        skillName: g.name,
        title:     stage.title,
        topics:    stage.topics,
        minutes,
        difficulty: stage.difficulty,
        desc: `Assessment score ${g.score}% against a ${g.required}% target for ${role.name}. ` +
              `This block closes ${Math.min(g.gap, Math.round((g.gap / 4) * w))}% of the gap by end of week ${w}.`,
        done: false,
      };
    });

    const extra = PRACTICE_BLOCKS[w - 1];
    tasks.push({
      id:        `w${w}-practice`,
      week:      w,
      skill:     'practice',
      skillName: 'Practice',
      title:     extra.title,
      topics:    extra.topics,
      minutes:   practiceMin,
      difficulty: extra.difficulty,
      desc:      "Applied practice keeps the week's learning retrievable under time pressure.",
      done:      false,
    });

    return { week: w, focus: focus.map((f) => f.name), tasks };
  });

  return { roleId: profile.role, dailyMinutes: daily, weeks };
}

module.exports = { generateAnalysis, generateRoadmap };
