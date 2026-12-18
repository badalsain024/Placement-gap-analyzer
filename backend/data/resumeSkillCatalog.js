const RESUME_SKILLS = [
  {
    id: 'java', name: 'Java', category: 'Programming Languages', aliases: ['java'],
    questionSkill: 'java',
    topics: ['OOP', 'Classes and Objects', 'Inheritance', 'Polymorphism', 'Memory & exceptions', 'Collections', 'Strings'],
  },
  {
    id: 'c', name: 'C / C++', category: 'Programming Languages', aliases: ['c++', 'cplusplus', 'cpp', 'c'],
    questionSkill: 'c',
    topics: ['Pointers', 'Memory', 'Behaviour'],
  },
  {
    id: 'python', name: 'Python', category: 'Programming Languages', aliases: ['python'],
    questionSkill: 'python',
    topics: ['Data types', 'Functions', 'Comprehensions'],
  },
  {
    id: 'javascript', name: 'JavaScript', category: 'Programming Languages', aliases: ['javascript', 'js'],
    questionSkill: 'javascript',
    topics: ['Types & coercion', 'Scope & hoisting', 'Async', 'Objects & this', 'Arrays', 'Promises', 'Async/Await'],
  },
  {
    id: 'react', name: 'React', category: 'Frameworks and Libraries', aliases: ['react', 'react.js', 'reactjs'],
    questionSkill: 'react',
    topics: ['Core concepts', 'Hooks', 'State', 'Performance', 'Components', 'Props', 'useEffect', 'Context API'],
  },
  {
    id: 'nodejs', name: 'Node.js', category: 'Runtime and Frameworks', aliases: ['node.js', 'nodejs', 'node js'],
    questionSkill: 'nodejs',
    topics: ['Runtime model', 'Modules', 'Async patterns', 'Streams'],
  },
  {
    id: 'express', name: 'Express.js', category: 'Frameworks and Libraries', aliases: ['express.js', 'expressjs', 'express'],
    questionSkill: 'express',
    topics: ['Middleware', 'Routing', 'Error handling'],
  },
  {
    id: 'mongodb', name: 'MongoDB', category: 'Databases', aliases: ['mongodb', 'mongo db'],
    questionSkill: 'mongodb',
    topics: ['Documents', 'Querying', 'Indexing', 'CRUD Operations', 'Aggregation'],
  },
  {
    id: 'mysql', name: 'MySQL', category: 'Databases', aliases: ['mysql', 'my sql'],
    questionSkill: 'sql',
    topics: ['Filtering', 'Joins', 'Aggregation', 'Set operations', 'Window functions'],
  },
  {
    id: 'sql', name: 'SQL', category: 'Databases', aliases: ['sql'],
    questionSkill: 'sql',
    topics: ['Filtering', 'Joins', 'Aggregation', 'Set operations', 'Window functions'],
  },
  {
    id: 'html', name: 'HTML', category: 'Web Technologies', aliases: ['html5', 'html'],
    questionSkill: 'html',
    topics: ['Semantics', 'Forms', 'Accessibility'],
  },
  {
    id: 'css', name: 'CSS', category: 'Web Technologies', aliases: ['css3', 'css'],
    questionSkill: 'css',
    topics: ['Box model', 'Layout', 'Specificity'],
  },
  {
    id: 'git', name: 'Git', category: 'Tools', aliases: ['git', 'github'],
    questionSkill: 'git',
    topics: ['Basics', 'Branching', 'Recovery'],
  },
];

function termPattern(term) {
  const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\s+/g, '\\s+');
  if (term.toLowerCase() === 'c') return /(?:^|[\s,;/({])c(?=$|[\s,;/)}])/i;
  return new RegExp(`(^|[^a-z0-9+#])${escaped}($|[^a-z0-9+#])`, 'i');
}

function extractResumeSkills(resumeText) {
  const text = typeof resumeText === 'string' ? resumeText : '';
  return RESUME_SKILLS.flatMap((skill) => {
    const matches = skill.aliases.filter((alias) => termPattern(alias).test(text));
    if (!matches.length) return [];
    return [{
      id: skill.id,
      label: skill.name,
      category: skill.category,
      matchedTerms: [...new Set(matches)],
    }];
  });
}

function getResumeSkill(id) {
  return RESUME_SKILLS.find((skill) => skill.id === id) || null;
}

module.exports = { RESUME_SKILLS, extractResumeSkills, getResumeSkill };
