const ROLES = [
  { id: 'frontend', name: 'Frontend Developer', blurb: 'Builds user interfaces and client-side logic.', req: { html: 70, css: 70, javascript: 80, react: 80, git: 65, dsa: 60 } },
  { id: 'fullstack', name: 'Full Stack Developer', blurb: 'Owns both the interface and the services behind it.', req: { javascript: 80, react: 75, nodejs: 70, express: 70, mongodb: 65, sql: 70, dsa: 75, git: 65 } },
  { id: 'backend', name: 'Backend Developer', blurb: 'Designs APIs, data models and server logic.', req: { nodejs: 75, express: 70, sql: 75, mongodb: 70, dsa: 75, dbms: 70, os: 60 } },
  { id: 'java', name: 'Java Developer', blurb: 'Enterprise application development on the JVM.', req: { java: 80, dsa: 80, dbms: 70, sql: 70, os: 65, git: 60 } },
  { id: 'data', name: 'Data Analyst', blurb: 'Turns raw data into decisions and reporting.', req: { sql: 80, python: 75, dbms: 75, aptitude: 70, communication: 65, dsa: 55 } },
];

module.exports = { ROLES };
