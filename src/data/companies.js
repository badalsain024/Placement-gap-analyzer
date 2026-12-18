/**
 * DEMO JOB DATA — not live vacancies.
 * Replace with GET /api/jobs once a backend exists. The shape is intentionally
 * close to what a jobs collection would return.
 */
export const COMPANIES = [
  {
    id: 'c1', company: 'Northwind Systems', role: 'Frontend Developer', roleId: 'frontend',
    location: 'Bengaluru (Hybrid)', ctc: '₹6.5 – 8 LPA', minCGPA: 7.0, maxBacklogs: 0,
    skills: { react: 75, javascript: 75, css: 65, git: 60, sql: 55 },
    criteria: ['B.Tech / BCA, 2026 batch', 'No active backlogs', 'Online test + 2 technical rounds'],
  },
  {
    id: 'c2', company: 'Vector Labs', role: 'Full Stack Developer', roleId: 'fullstack',
    location: 'Pune (On-site)', ctc: '₹8 – 11 LPA', minCGPA: 7.5, maxBacklogs: 0,
    skills: { javascript: 80, react: 75, nodejs: 70, mongodb: 65, sql: 70, dsa: 70 },
    criteria: ['CS / IT branches only', 'Minimum 75% in 10th and 12th', 'DSA round + system design discussion'],
  },
  {
    id: 'c3', company: 'Trisys Infotech', role: 'Java Developer', roleId: 'java',
    location: 'Hyderabad (On-site)', ctc: '₹4.5 – 6 LPA', minCGPA: 6.5, maxBacklogs: 1,
    skills: { java: 75, dsa: 70, sql: 65, dbms: 65, os: 55 },
    criteria: ['Any engineering branch', 'Up to 1 backlog allowed', 'Aptitude + technical + HR'],
  },
  {
    id: 'c4', company: 'Beacon Analytics', role: 'Data Analyst', roleId: 'data',
    location: 'Gurugram (Hybrid)', ctc: '₹6 – 9 LPA', minCGPA: 7.0, maxBacklogs: 0,
    skills: { sql: 80, python: 70, dbms: 70, aptitude: 65, communication: 65 },
    criteria: ['Strong SQL screening round', 'Case study presentation', '2026 graduates'],
  },
  {
    id: 'c5', company: 'Orbit Cloud', role: 'Backend Developer', roleId: 'backend',
    location: 'Remote (India)', ctc: '₹7 – 10 LPA', minCGPA: 6.8, maxBacklogs: 0,
    skills: { nodejs: 75, express: 70, mongodb: 70, sql: 65, dsa: 70 },
    criteria: ['Take-home API assignment', 'Git workflow assessment', 'No location constraint'],
  },
  {
    id: 'c6', company: 'Meridian Software', role: 'Frontend Developer', roleId: 'frontend',
    location: 'Noida (On-site)', ctc: '₹5 – 7 LPA', minCGPA: 6.0, maxBacklogs: 2,
    skills: { html: 65, css: 65, javascript: 70, react: 65, git: 55 },
    criteria: ['All branches eligible', 'Up to 2 backlogs allowed', 'Machine coding round'],
  },
  {
    id: 'c7', company: 'Halcyon Tech', role: 'Full Stack Developer', roleId: 'fullstack',
    location: 'Chennai (Hybrid)', ctc: '₹9 – 13 LPA', minCGPA: 8.0, maxBacklogs: 0,
    skills: { javascript: 85, react: 80, nodejs: 80, dsa: 80, sql: 75, mongodb: 70 },
    criteria: ['Top-tier screening, 8.0 CGPA cut-off', '3 technical rounds including DSA', 'Prior internship preferred'],
  },
  {
    id: 'c8', company: 'Kestrel Digital', role: 'Backend Developer', roleId: 'backend',
    location: 'Indore (On-site)', ctc: '₹4 – 6 LPA', minCGPA: 6.0, maxBacklogs: 2,
    skills: { nodejs: 65, express: 60, sql: 65, dbms: 60, git: 55 },
    criteria: ['Open to all branches', 'Bond-free offer', 'Technical + HR round'],
  },
];
