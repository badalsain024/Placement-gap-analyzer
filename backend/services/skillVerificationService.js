const DIFFICULTIES = ['Easy', 'Medium', 'Hard'];
const PROFICIENCY_BANDS = [
  { min: 0, max: 39, label: 'Beginner', status: 'not-yet-demonstrated' },
  { min: 40, max: 59, label: 'Basic', status: 'needs-improvement' },
  { min: 60, max: 79, label: 'Intermediate', status: 'demonstrated' },
  { min: 80, max: 100, label: 'Strong', status: 'demonstrated' },
];

const difficultyRank = (difficulty) => Math.max(0, DIFFICULTIES.indexOf(difficulty));

function chooseQuestionIndex(questions, alreadyServed, currentDifficulty, wasCorrect) {
  const used = new Set(alreadyServed);
  const targetRank = Math.max(0, Math.min(2, difficultyRank(currentDifficulty) + (wasCorrect ? 1 : -1)));
  const candidates = questions.map((question, index) => ({ question, index }))
    .filter(({ index }) => !used.has(index))
    .sort((left, right) => {
      const leftDistance = Math.abs(difficultyRank(left.question.difficulty) - targetRank);
      const rightDistance = Math.abs(difficultyRank(right.question.difficulty) - targetRank);
      if (leftDistance !== rightDistance) return leftDistance - rightDistance;
      return wasCorrect
        ? difficultyRank(right.question.difficulty) - difficultyRank(left.question.difficulty)
        : difficultyRank(left.question.difficulty) - difficultyRank(right.question.difficulty);
    });
  return candidates.length ? candidates[0].index : -1;
}

function chooseInitialQuestionIndex(questions, targetDifficulty = 'Medium') {
  const targetRank = difficultyRank(targetDifficulty);
  const candidates = questions.map((question, index) => ({ question, index }))
    .sort((left, right) => {
      const difference = Math.abs(difficultyRank(left.question.difficulty) - targetRank) -
        Math.abs(difficultyRank(right.question.difficulty) - targetRank);
      return difference || difficultyRank(right.question.difficulty) - difficultyRank(left.question.difficulty);
    });
  return candidates.length ? candidates[0].index : -1;
}

function safeQuestion(question) {
  const {
    _correctAnswer, correctAnswer, explanation, answer, source, bankId,
    ...publicQuestion
  } = question;
  return publicQuestion;
}

function scoreSkillAttempt(questions, answers) {
  const answerByIndex = new Map(answers.map((answer) => [answer.questionIndex, answer]));
  const difficulty = Object.fromEntries(DIFFICULTIES.map((level) => [level, { correct: 0, total: 0, accuracy: null }]));
  const topics = new Map();
  let correct = 0;
  const reviewedAnswers = [];

  for (const [questionIndex, question] of questions.entries()) {
    const answer = answerByIndex.get(questionIndex);
    if (!answer) continue;
    const ok = answer.given === question._correctAnswer;
    correct += ok ? 1 : 0;
    const diff = difficulty[question.difficulty];
    if (diff) {
      diff.total += 1;
      diff.correct += ok ? 1 : 0;
    }
    const topic = question.topic || question.skill;
    const topicResult = topics.get(topic) || { topic, correct: 0, total: 0, accuracy: null };
    topicResult.total += 1;
    topicResult.correct += ok ? 1 : 0;
    topics.set(topic, topicResult);
    reviewedAnswers.push({
      questionId: question._id,
      question: question.question,
      type: question.type,
      code: question.code || '',
      options: question.options,
      topic,
      difficulty: question.difficulty,
      given: answer.given,
      correctAnswer: question._correctAnswer,
      ok,
      explanation: question.explanation || '',
    });
  }

  for (const row of Object.values(difficulty)) {
    row.accuracy = row.total ? Math.round((row.correct / row.total) * 100) : null;
  }
  for (const row of topics.values()) row.accuracy = Math.round((row.correct / row.total) * 100);
  const total = reviewedAnswers.length;
  const accuracy = total ? Math.round((correct / total) * 100) : 0;
  const band = PROFICIENCY_BANDS.find(({ min, max }) => accuracy >= min && accuracy <= max);
  const topicPerformance = [...topics.values()].sort((a, b) => a.accuracy - b.accuracy);
  const weakTopics = topicPerformance.filter((item) => item.accuracy < 60).map((item) => item.topic);
  const prepTopics = (weakTopics.length ? weakTopics : topicPerformance.slice(0, 2).map((item) => item.topic)).slice(0, 3);

  return {
    total,
    correct,
    incorrect: total - correct,
    accuracy,
    difficultyPerformance: difficulty,
    topicPerformance,
    proficiency: band.label,
    verificationStatus: band.status,
    reviewAnswers: reviewedAnswers,
    weakTopics,
    prepTopics,
    disclaimer: 'This short quiz is an internal indicator of demonstrated knowledge for the sampled topics. It is not a certification or a definitive judgment of real-world ability.',
  };
}

function makeInterviewQuestions(skill, topics) {
  return topics.map((topic) => ({
    topic,
    question: `Explain ${topic} in ${skill.label} and give an example of how you would apply it.`,
    followUp: `What edge case or trade-off would you consider when working with ${topic}?`,
  }));
}

module.exports = {
  DIFFICULTIES,
  PROFICIENCY_BANDS,
  chooseQuestionIndex,
  chooseInitialQuestionIndex,
  safeQuestion,
  scoreSkillAttempt,
  makeInterviewQuestions,
};
