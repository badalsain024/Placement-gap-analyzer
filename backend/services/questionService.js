/**
 * Question generation service.
 * Primary: OpenAI structured JSON generation.
 * Fallback: existing question bank with shuffle + history-aware deduplication.
 */
const OpenAI = require('openai');
const Question = require('../models/Question');
const StudentQuestionHistory = require('../models/StudentQuestionHistory');
const { QUESTIONS } = require('../data/questions');

let openai = null;
if (process.env.OPENAI_API_KEY && !process.env.OPENAI_API_KEY.startsWith('sk-your')) {
  openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
}

// Map old level numbers to new difficulty strings
const LEVEL_TO_DIFF = { 1: 'Easy', 2: 'Medium', 3: 'Hard' };
const DIFF_TO_LEVEL = { Easy: 1, Medium: 2, Hard: 3 };

function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function adaptiveAssessmentConfig(prevPerformance) {
  if (!prevPerformance) return { easy: 5, medium: 5, hard: 5 };

  const easy = prevPerformance.easy ?? null;
  const medium = prevPerformance.medium ?? null;
  const hard = prevPerformance.hard ?? null;
  let config = { easy: 5, medium: 5, hard: 5 };

  if (easy !== null && easy < 50) {
    config.easy += 2;
    config.hard -= 1;
  } else if (easy !== null && easy >= 75) {
    config.easy -= 1;
  }

  if (medium !== null && medium < 50) {
    config.medium += 1;
  } else if (medium !== null && medium >= 80) {
    config.medium -= 1;
  }

  if (hard !== null && hard >= 75) {
    config.hard += 2;
  } else if (hard !== null && hard < 40) {
    config.hard -= 1;
  }

  config.easy = Math.max(3, Math.min(8, config.easy));
  config.medium = Math.max(3, Math.min(7, config.medium));
  config.hard = Math.max(2, Math.min(7, config.hard));

  let total = config.easy + config.medium + config.hard;
  while (total > 15) {
    if (config.hard > 2 && config.hard >= config.medium) config.hard--;
    else if (config.medium > 3) config.medium--;
    else config.easy--;
    total--;
  }
  while (total < 15) {
    config.hard++;
    total++;
  }

  return config;
}

/**
 * Ensure all bank questions are seeded into MongoDB Question collection.
 * Idempotent — skips existing bankIds.
 */
async function seedBankIfNeeded() {
  const count = await Question.countDocuments({ source: 'bank' });
  if (count >= QUESTIONS.length) return;

  const ops = QUESTIONS.map((q) => ({
    updateOne: {
      filter: { bankId: q.id },
      update: {
        $setOnInsert: {
          skill:         q.skill,
          topic:         q.topic,
          difficulty:    LEVEL_TO_DIFF[q.level] || 'Medium',
          question:      q.q,
          options:       q.opts,
          correctAnswer: q.a,
          explanation:   '',
          type:          q.type || 'mcq',
          code:          q.code || '',
          source:        'bank',
          bankId:        q.id,
        },
      },
      upsert: true,
    },
  }));
  await Question.bulkWrite(ops);
}

/**
 * Generate questions via OpenAI for given skills/topics/difficulty.
 * Returns array of validated question objects (not yet saved).
 */
async function generateViaOpenAI({ skills, topics, difficulty, count, role, previousPerformance }) {
  if (!openai) return [];

  const diffLabel = difficulty;
  const skillList = skills.join(', ');
  const topicList = topics.length ? topics.join(', ') : skillList;
  const perfNote  = previousPerformance
    ? `The student previously scored ${previousPerformance}% on ${diffLabel} questions.`
    : '';

  const prompt = `You are a technical assessment question generator for placement preparation.

Generate exactly ${count} ${diffLabel} difficulty multiple-choice questions for a student targeting the role of ${role}.
Skills to cover: ${skillList}
Topics to focus on: ${topicList}
${perfNote}

Rules:
- Each question must be genuinely ${diffLabel} difficulty.
- Easy: basic definitions, simple output, fundamental concepts.
- Medium: practical application, code output, logical reasoning.
- Hard: advanced DSA, optimization, complex scenarios, edge cases.
- 4 answer options each, exactly one correct.
- Options must be plausible — no obviously wrong distractors.
- Use "type": "mcq" for multiple-choice concepts, "code" for code-output reasoning, "scenario" for applied situations, or "conceptual" for direct technical explanations.
- For code questions include a short code snippet in the "code" field.
- Never repeat the same question.

Respond ONLY with a valid JSON array. No markdown, no explanation. Format:
[
  {
    "skill": "javascript",
    "topic": "Arrays",
    "difficulty": "${diffLabel}",
    "question": "Question text here",
    "code": "",
    "options": ["Option A", "Option B", "Option C", "Option D"],
    "correctAnswer": 1,
    "explanation": "Brief explanation of why the answer is correct",
    "type": "conceptual"
  }
]`;

  try {
    const completion = await openai.chat.completions.create({
      model: 'gpt-3.5-turbo',
      messages: [{ role: 'user', content: prompt }],
      max_tokens: 2000,
      temperature: 0.8,
      response_format: { type: 'json_object' },
    });

    const raw = completion.choices[0]?.message?.content || '{}';
    // OpenAI json_object mode wraps in an object — handle both array and wrapped
    let parsed;
    try {
      parsed = JSON.parse(raw);
    } catch {
      return [];
    }

    const arr = Array.isArray(parsed) ? parsed : (parsed.questions || parsed.data || Object.values(parsed)[0] || []);
    if (!Array.isArray(arr)) return [];

    // Validate each question
    return arr.filter((q) =>
      q &&
      typeof q.question === 'string' && q.question.length > 10 &&
      Array.isArray(q.options) && q.options.length === 4 &&
      typeof q.correctAnswer === 'number' &&
      q.correctAnswer >= 0 && q.correctAnswer <= 3 &&
      typeof q.skill === 'string' &&
      ['Easy', 'Medium', 'Hard'].includes(q.difficulty)
    ).slice(0, count);
  } catch (err) {
    console.error('OpenAI question generation error:', err.message);
    return [];
  }
}

/**
 * Save AI-generated questions to MongoDB and return their documents.
 */
async function saveAIQuestions(rawQuestions) {
  const saved = [];
  for (const q of rawQuestions) {
    try {
      const doc = await Question.create({
        skill:         q.skill,
        topic:         q.topic || q.skill,
        difficulty:    q.difficulty,
        question:      q.question,
        options:       q.options,
        correctAnswer: q.correctAnswer,
        explanation:   q.explanation || '',
        type:          ['mcq', 'code', 'scenario', 'conceptual'].includes(q.type) ? q.type : 'mcq',
        code:          q.code || '',
        source:        'ai',
        bankId:        '',
      });
      saved.push(doc);
    } catch (e) {
      console.error('Failed to save AI question:', e.message);
    }
  }
  return saved;
}

/**
 * Get recently used question IDs for a user (last 30 days).
 */
async function getRecentlyUsed(userId) {
  const since = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
  const history = await StudentQuestionHistory.find({
    user: userId,
    attemptDate: { $gte: since },
  }).select('question').lean();
  return history.map((h) => h.question.toString());
}

/**
 * Pick questions from bank with shuffle, avoiding recently used.
 * Falls back to allowing repeats if pool is exhausted.
 */
async function pickFromBank({ skills, difficulty, count, recentlyUsed }) {
  await seedBankIfNeeded();

  const query = {
    source: 'bank',
    skill: { $in: skills },
    difficulty,
  };

  // Try to avoid recently used
  const fresh = await Question.find({
    ...query,
    _id: { $nin: recentlyUsed },
  }).lean();

  let pool = shuffle(fresh);

  if (pool.length < count) {
    // Allow repeats from full pool
    const all = await Question.find(query).lean();
    const extra = shuffle(all).filter((q) => !pool.find((p) => p._id.toString() === q._id.toString()));
    pool = [...pool, ...extra];
  }

  return pool.slice(0, count);
}

/**
 * Shuffle answer options of a question without changing the correct answer.
 * Returns new options array and new correctAnswer index.
 */
function shuffleOptions(question) {
  const indices = shuffle([0, 1, 2, 3]);
  const newOptions = indices.map((i) => question.options[i]);
  const newCorrect = indices.indexOf(question.correctAnswer);
  return { options: newOptions, correctAnswer: newCorrect };
}

/**
 * Main entry point: generate a set of questions for an assessment.
 *
 * @param {Object} params
 * @param {string} params.userId
 * @param {string[]} params.skills
 * @param {string} params.role
 * @param {string} params.type  - 'baseline'|'retake'|'checkpoint'|'final'
 * @param {number} [params.weekNumber]
 * @param {string[]} [params.topics]  - for checkpoint: restrict to these topics
 * @param {Object} [params.prevPerformance]  - { easy, medium, hard } percentages
 * @param {Object} [params.config]  - { easy, medium, hard } counts
 * @returns {Promise<Array>} array of safe question objects (no correctAnswer)
 */
async function generateAssessmentQuestions({
  userId,
  skills,
  role,
  type = 'baseline',
  weekNumber = null,
  topics = [],
  prevPerformance = null,
  config = { easy: 5, medium: 5, hard: 5 },
}) {
  await seedBankIfNeeded();
  const recentlyUsed = await getRecentlyUsed(userId);

  const result = [];
  const savedIds = [];

  for (const [diff, count] of [['Easy', config.easy], ['Medium', config.medium], ['Hard', config.hard]]) {
    if (!count) continue;

    let questions = [];

    // Try OpenAI first
    if (openai) {
      const raw = await generateViaOpenAI({
        skills,
        topics: topics.length ? topics : skills,
        difficulty: diff,
        count,
        role,
        previousPerformance: prevPerformance?.[diff.toLowerCase()],
      });
      if (raw.length >= count) {
        questions = await saveAIQuestions(raw.slice(0, count));
      }
    }

    // Fallback to bank
    if (questions.length < count) {
      const needed = count - questions.length;
      const bankQs = await pickFromBank({
        skills,
        difficulty: diff,
        count: needed,
        recentlyUsed,
      });
      questions = [...questions, ...bankQs];
    }

    // Shuffle options for each question
    for (const q of questions) {
      const { options, correctAnswer } = shuffleOptions(q);
      result.push({
        _id:        q._id,
        skill:      q.skill,
        topic:      q.topic,
        difficulty: q.difficulty,
        question:   q.question,
        options,
        type:       q.type,
        code:       q.code,
        source:     q.source,
        // Store shuffled correctAnswer temporarily for scoring — will be stripped before sending to client
        _correctAnswer: correctAnswer,
        explanation: q.explanation,
      });
      savedIds.push(q._id);
    }
  }

  // Shuffle the full question order
  const shuffled = shuffle(result);

  // Record history
  if (savedIds.length) {
    const historyDocs = savedIds.map((qId) => ({
      user:           userId,
      question:       qId,
      assessmentType: type,
      weekNumber,
      attemptDate:    new Date(),
    }));
    await StudentQuestionHistory.insertMany(historyDocs, { ordered: false }).catch(() => {});
  }

  return shuffled;
}

module.exports = {
  generateAssessmentQuestions,
  seedBankIfNeeded,
  adaptiveAssessmentConfig,
  LEVEL_TO_DIFF,
  DIFF_TO_LEVEL,
};
