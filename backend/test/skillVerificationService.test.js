const test = require('node:test');
const assert = require('node:assert/strict');
const {
  chooseQuestionIndex,
  chooseInitialQuestionIndex,
  safeQuestion,
  scoreSkillAttempt,
} = require('../services/skillVerificationService');

const sampleQuestions = [
  { difficulty: 'Easy', topic: 'Basics' },
  { difficulty: 'Medium', topic: 'Functions' },
  { difficulty: 'Hard', topic: 'Async' },
];

test('adaptive selection moves up after a correct response and down after an incorrect one', () => {
  assert.equal(chooseQuestionIndex(sampleQuestions, [1], 'Medium', true), 2);
  assert.equal(chooseQuestionIndex(sampleQuestions, [1], 'Medium', false), 0);
  assert.equal(chooseQuestionIndex(sampleQuestions, [0, 1, 2], 'Hard', true), -1);
});

test('initial question uses the previous skill result when a difficulty is available', () => {
  assert.equal(chooseInitialQuestionIndex(sampleQuestions, 'Hard'), 2);
  assert.equal(chooseInitialQuestionIndex(sampleQuestions, 'Easy'), 0);
});

test('scoring calculates difficulty, topic, proficiency and status from stored answer keys', () => {
  const questions = [
    { _id: 'q1', _correctAnswer: 1, difficulty: 'Easy', topic: 'Basics', question: 'Q1', options: ['A', 'B'] },
    { _id: 'q2', _correctAnswer: 0, difficulty: 'Medium', topic: 'Promises', question: 'Q2', options: ['A', 'B'] },
    { _id: 'q3', _correctAnswer: 1, difficulty: 'Hard', topic: 'Promises', question: 'Q3', options: ['A', 'B'] },
  ];
  const result = scoreSkillAttempt(questions, [
    { questionIndex: 0, given: 1 },
    { questionIndex: 1, given: 1 },
    { questionIndex: 2, given: 1 },
  ]);
  assert.equal(result.total, 3);
  assert.equal(result.correct, 2);
  assert.equal(result.accuracy, 67);
  assert.equal(result.proficiency, 'Intermediate');
  assert.equal(result.verificationStatus, 'demonstrated');
  assert.equal(result.difficultyPerformance.Easy.accuracy, 100);
  assert.equal(result.difficultyPerformance.Medium.accuracy, 0);
  assert.equal(result.topicPerformance.find((item) => item.topic === 'Promises').accuracy, 50);
  assert.equal(result.reviewAnswers[1].correctAnswer, 0);
});

test('question serializer removes answer keys and explanations until submission', () => {
  const result = safeQuestion({
    _id: 'question-id',
    question: 'Question',
    options: ['A', 'B'],
    _correctAnswer: 1,
    explanation: 'Answer explanation',
  });
  assert.equal(result.question, 'Question');
  assert.equal('_correctAnswer' in result, false);
  assert.equal('correctAnswer' in result, false);
  assert.equal('explanation' in result, false);
});
