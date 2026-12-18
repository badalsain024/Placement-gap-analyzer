/**
 * Skill catalogue used by profile setup, the question bank and every analysis screen.
 * Adding a skill here only makes it selectable — questions must also be added in
 * questions.js for it to be assessable.
 */
export const SKILL_GROUPS = [
  {
    id: 'prog',
    label: 'Programming languages',
    skills: [
      { id: 'java', name: 'Java' },
      { id: 'python', name: 'Python' },
      { id: 'c', name: 'C / C++' },
      { id: 'javascript', name: 'JavaScript' },
    ],
  },
  {
    id: 'web',
    label: 'Web development',
    skills: [
      { id: 'html', name: 'HTML' },
      { id: 'css', name: 'CSS' },
      { id: 'react', name: 'React' },
      { id: 'nodejs', name: 'Node.js' },
      { id: 'express', name: 'Express' },
      { id: 'mongodb', name: 'MongoDB' },
    ],
  },
  {
    id: 'cs',
    label: 'CS fundamentals',
    skills: [
      { id: 'dsa', name: 'DSA' },
      { id: 'dbms', name: 'DBMS' },
      { id: 'os', name: 'Operating Systems' },
      { id: 'cn', name: 'Computer Networks' },
    ],
  },
  {
    id: 'other',
    label: 'Other',
    skills: [
      { id: 'sql', name: 'SQL' },
      { id: 'git', name: 'Git' },
      { id: 'aptitude', name: 'Aptitude' },
      { id: 'communication', name: 'Communication' },
    ],
  },
];

export const ALL_SKILLS = SKILL_GROUPS.flatMap((g) =>
  g.skills.map((s) => ({ ...s, group: g.id }))
);

export const skillName = (id) => (ALL_SKILLS.find((s) => s.id === id) || { name: id }).name;

/**
 * Deterministic sub-topic difficulty curve. Offsets are applied to a skill's
 * measured score to show the shape of a subject the assessment cannot fully
 * cover in one sitting. Never random — documented and fixed.
 */
export const SUBTOPICS = {
  dsa: [
    ['Arrays', 24], ['Hashing', 17], ['Linked List', 3],
    ['Trees', -13], ['Graphs', -22], ['Dynamic Programming', -30],
  ],
  sql: [
    ['SELECT & filtering', 22], ['Joins', 4], ['Grouping', -6],
    ['Subqueries', -14], ['Window functions', -24],
  ],
  javascript: [
    ['Syntax & types', 20], ['Array methods', 10], ['Closures', -6],
    ['Async / event loop', -16], ['Prototypes', -22],
  ],
  react: [
    ['Components & props', 18], ['State', 8], ['Effects', -6],
    ['Routing & context', -12], ['Performance', -22],
  ],
  nodejs: [['Modules', 18], ['Routing', 6], ['Async handling', -8], ['Streams & auth', -20]],
  java: [['Syntax & OOP', 18], ['Collections', 4], ['Exceptions', -8], ['Streams & threads', -22]],
  python: [['Syntax', 20], ['Data structures', 8], ['File & libraries', -10], ['OOP', -18]],
  dbms: [['Keys & ER', 18], ['Normalisation', 2], ['Transactions', -12], ['Indexing', -20]],
  os: [['Processes', 18], ['Scheduling', 4], ['Synchronisation', -12], ['Memory', -20]],
  cn: [['Layers', 18], ['TCP/UDP', 2], ['HTTP & DNS', -8], ['Subnetting', -20]],
};
