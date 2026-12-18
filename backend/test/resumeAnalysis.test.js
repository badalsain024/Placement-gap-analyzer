const test = require('node:test');
const assert = require('node:assert/strict');
const { analyzeSections, contentToText, skillComparison } = require('../services/resumeAnalysisService');

test('resume scoring exposes weighted section checks that total 100 points', () => {
  const sections = analyzeSections(
    `name@example.com\nProfessional summary\nTechnical skills\nEducation\nProjects\nExperience\nCertifications\n• readable bullet\n${'Supporting resume detail. '.repeat(12)}`,
    {
      personal: { fullName: 'Student', email: 'name@example.com' },
      summary: 'A focused summary describing verified technical experience and goals.',
      skills: ['JavaScript', 'React', 'Git'],
      education: [{ degree: 'B.Tech', institution: 'College' }],
      projects: [{ name: 'Project', description: 'Built an app' }],
      experience: [{ title: 'Intern', company: 'Company' }],
      certifications: [{ name: 'Certificate' }],
    }
  );
  assert.equal(sections.reduce((sum, section) => sum + section.weight, 0), 100);
  assert.equal(sections.reduce((sum, section) => sum + section.score, 0), 100);
  assert.ok(sections.every((section) => section.score === 0 || section.score === section.weight));
});

test('resume text combines editable content without inventing fields', () => {
  const text = contentToText({
    personal: { fullName: 'Ada Student', email: 'ada@example.test' },
    education: [{ degree: 'BSc', institution: 'Example College' }],
    projects: [{ name: 'Portfolio', description: 'A real project description' }],
  });
  assert.match(text, /Ada Student/);
  assert.match(text, /Example College/);
  assert.match(text, /A real project description/);
  assert.doesNotMatch(text, /undefined|null/);
});

test('role skill comparison distinguishes resume claims, profile claims and assessment evidence', () => {
  const result = skillComparison(
    'JavaScript, React, Git',
    'Frontend Developer',
    ['javascript', 'react'],
    { skills: { javascript: 85, css: 60 } },
    ['python']
  );
  assert.deepEqual(result.resumeSkills.map((skill) => skill.id), ['javascript', 'react', 'git']);
  assert.deepEqual(result.declaredButNotAssessed.map((skill) => skill.id), ['react', 'git']);
  assert.deepEqual(result.assessedButNotMentioned.map((skill) => skill.id), ['css']);
  assert.deepEqual(result.profileDeclaredSkills.map((skill) => skill.id), ['python']);
});
