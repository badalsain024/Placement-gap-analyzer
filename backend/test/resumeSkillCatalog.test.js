const test = require('node:test');
const assert = require('node:assert/strict');
const { extractResumeSkills } = require('../data/resumeSkillCatalog');

test('resume skill extraction groups known technologies by category', () => {
  const skills = extractResumeSkills(
    'Technical skills: Java, Python, JavaScript, ReactJS, Node.js, Express.js, MongoDB, MySQL, HTML5, CSS, Git, C++'
  );
  assert.deepEqual(skills.map((skill) => skill.id), [
    'java', 'c', 'python', 'javascript', 'react', 'nodejs', 'express',
    'mongodb', 'mysql', 'html', 'css', 'git',
  ]);
  assert.equal(skills.find((skill) => skill.id === 'react').category, 'Frameworks and Libraries');
  assert.equal(skills.find((skill) => skill.id === 'mysql').category, 'Databases');
});

test('skill extraction avoids treating a letter in ordinary prose as the C language', () => {
  const skills = extractResumeSkills('The candidate communicates clearly and completed a project.');
  assert.deepEqual(skills, []);
});
