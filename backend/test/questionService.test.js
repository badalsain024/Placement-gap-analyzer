const test = require('node:test');
const assert = require('node:assert/strict');
const { adaptiveAssessmentConfig } = require('../services/questionService');

test('baseline performance uses an even 5/5/5 assessment mix', () => {
  assert.deepEqual(adaptiveAssessmentConfig(null), { easy: 5, medium: 5, hard: 5 });
});

test('weak easy and medium performance adds easier questions', () => {
  const config = adaptiveAssessmentConfig({ easy: 40, medium: 40, hard: 30 });
  assert.equal(config.easy + config.medium + config.hard, 15);
  assert.ok(config.easy >= config.medium);
  assert.ok(config.easy >= config.hard);
});

test('strong performance shifts questions toward hard difficulty', () => {
  const config = adaptiveAssessmentConfig({ easy: 90, medium: 85, hard: 80 });
  assert.equal(config.easy + config.medium + config.hard, 15);
  assert.ok(config.hard >= 5);
  assert.ok(config.easy >= 3);
});

test('every adapted mix stays within supported difficulty bounds', () => {
  for (const easy of [0, 25, 50, 75, 100]) {
    for (const medium of [0, 25, 50, 75, 100]) {
      for (const hard of [0, 25, 50, 75, 100]) {
        const config = adaptiveAssessmentConfig({ easy, medium, hard });
        assert.equal(config.easy + config.medium + config.hard, 15);
        assert.ok(config.easy >= 3 && config.easy <= 8);
        assert.ok(config.medium >= 3 && config.medium <= 7);
        assert.ok(config.hard >= 2 && config.hard <= 7);
      }
    }
  }
});
