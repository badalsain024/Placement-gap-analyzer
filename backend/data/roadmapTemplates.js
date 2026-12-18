const TOPIC_PLAN = {
  sql: [
    { title: 'SQL fundamentals', topics: ['SELECT & projections', 'WHERE filters', 'ORDER BY, LIMIT', 'DISTINCT'], difficulty: 'Beginner' },
    { title: 'Grouping and joins', topics: ['GROUP BY', 'HAVING', 'INNER & LEFT JOIN', 'Aggregate functions'], difficulty: 'Intermediate' },
    { title: 'Subqueries and sets', topics: ['Subqueries', 'EXISTS / IN', 'UNION vs UNION ALL', 'CASE expressions'], difficulty: 'Intermediate' },
    { title: 'Query practice and revision', topics: ['Window functions', 'Query optimisation basics', 'Interview query sets'], difficulty: 'Advanced' },
  ],
  dsa: [
    { title: 'Arrays and hashing', topics: ['Two pointers', 'Prefix sums', 'Hash maps & sets', 'Frequency counting'], difficulty: 'Beginner' },
    { title: 'Linked lists and stacks', topics: ['Reversal', 'Cycle detection', 'Monotonic stack', 'Queue using stacks'], difficulty: 'Intermediate' },
    { title: 'Trees and sliding window', topics: ['Traversals', 'BST operations', 'Sliding window patterns', 'Binary search on answer'], difficulty: 'Intermediate' },
    { title: 'Graphs, DP and revision', topics: ['BFS / DFS', 'Shortest paths', 'DP on subsequences', 'Pattern revision'], difficulty: 'Advanced' },
  ],
  javascript: [
    { title: 'Language core', topics: ['Types & coercion', 'let/const & scope', 'Array methods'], difficulty: 'Beginner' },
    { title: 'Functions and objects', topics: ['Closures', 'this binding', 'Destructuring & spread'], difficulty: 'Intermediate' },
    { title: 'Asynchronous JavaScript', topics: ['Promises', 'async/await', 'Event loop & microtasks'], difficulty: 'Intermediate' },
    { title: 'Applied JS revision', topics: ['Prototypes', 'Error handling', 'Output-based interview questions'], difficulty: 'Advanced' },
  ],
  react: [
    { title: 'Components and props', topics: ['JSX', 'Props & composition', 'Conditional rendering', 'Lists & keys'], difficulty: 'Beginner' },
    { title: 'State and effects', topics: ['useState', 'useEffect & dependencies', 'Controlled forms'], difficulty: 'Intermediate' },
    { title: 'Data flow and routing', topics: ['Lifting state', 'Context API', 'React Router', 'Fetching patterns'], difficulty: 'Intermediate' },
    { title: 'Performance and project', topics: ['useMemo / useCallback', 'React.memo', 'Build one dashboard project'], difficulty: 'Advanced' },
  ],
  nodejs: [
    { title: 'Node basics', topics: ['Modules & npm', 'File system', 'Event loop model'], difficulty: 'Beginner' },
    { title: 'Building APIs', topics: ['HTTP module', 'Routing', 'JSON request handling'], difficulty: 'Intermediate' },
    { title: 'Async and errors', topics: ['Promises in Node', 'Error middleware', 'Environment config'], difficulty: 'Intermediate' },
    { title: 'Production concerns', topics: ['Streams', 'Auth with JWT', 'Logging & debugging'], difficulty: 'Advanced' },
  ],
  express: [
    { title: 'Express essentials', topics: ['App setup', 'Routes', 'Route parameters'], difficulty: 'Beginner' },
    { title: 'Middleware', topics: ['Custom middleware', 'Body parsing', 'CORS'], difficulty: 'Intermediate' },
    { title: 'REST API design', topics: ['REST conventions', 'Status codes', 'Validation'], difficulty: 'Intermediate' },
    { title: 'Secure and test', topics: ['Error middleware', 'Auth routes', 'Testing with Postman'], difficulty: 'Advanced' },
  ],
  mongodb: [
    { title: 'Documents and CRUD', topics: ['Collections', 'Insert & find', 'Query operators'], difficulty: 'Beginner' },
    { title: 'Schema design', topics: ['Mongoose schemas', 'Embedding vs referencing', 'Validation'], difficulty: 'Intermediate' },
    { title: 'Aggregation', topics: ['$match / $group', '$lookup', '$project'], difficulty: 'Intermediate' },
    { title: 'Indexes and revision', topics: ['Compound indexes', 'explain()', 'Interview questions'], difficulty: 'Advanced' },
  ],
  java: [
    { title: 'Java core', topics: ['Data types', 'Control flow', 'Strings'], difficulty: 'Beginner' },
    { title: 'OOP in Java', topics: ['Inheritance', 'Interfaces', 'Polymorphism', 'Abstraction'], difficulty: 'Intermediate' },
    { title: 'Collections and exceptions', topics: ['List / Set / Map', 'Iterators', 'Checked vs unchecked'], difficulty: 'Intermediate' },
    { title: 'Advanced Java', topics: ['Streams API', 'Multithreading basics', 'JVM memory model'], difficulty: 'Advanced' },
  ],
  python: [
    { title: 'Python basics', topics: ['Data types', 'Control flow', 'Functions'], difficulty: 'Beginner' },
    { title: 'Data structures', topics: ['Lists & dicts', 'Comprehensions', 'Sets & tuples'], difficulty: 'Intermediate' },
    { title: 'Working with data', topics: ['File handling', 'pandas basics', 'Data cleaning'], difficulty: 'Intermediate' },
    { title: 'Applied Python', topics: ['OOP in Python', 'Exception handling', 'Mini data project'], difficulty: 'Advanced' },
  ],
  dbms: [
    { title: 'Relational model', topics: ['Keys', 'Relationships', 'ER diagrams'], difficulty: 'Beginner' },
    { title: 'Normalisation', topics: ['1NF, 2NF, 3NF', 'BCNF', 'Anomalies'], difficulty: 'Intermediate' },
    { title: 'Transactions', topics: ['ACID', 'Concurrency control', 'Isolation levels'], difficulty: 'Intermediate' },
    { title: 'Indexing and revision', topics: ['B+ trees', 'Query execution', 'Interview set'], difficulty: 'Advanced' },
  ],
  os: [
    { title: 'Processes and threads', topics: ['Process states', 'Threads', 'Context switching'], difficulty: 'Beginner' },
    { title: 'Scheduling', topics: ['FCFS, SJF, Round Robin', 'Turnaround time'], difficulty: 'Intermediate' },
    { title: 'Synchronisation', topics: ['Critical section', 'Semaphores', 'Deadlock conditions'], difficulty: 'Intermediate' },
    { title: 'Memory management', topics: ['Paging', 'Segmentation', 'Page replacement'], difficulty: 'Advanced' },
  ],
  cn: [
    { title: 'Network basics', topics: ['OSI & TCP/IP layers', 'IP addressing'], difficulty: 'Beginner' },
    { title: 'Transport layer', topics: ['TCP vs UDP', 'Handshake', 'Flow control'], difficulty: 'Intermediate' },
    { title: 'Application layer', topics: ['HTTP / HTTPS', 'DNS', 'REST over HTTP'], difficulty: 'Intermediate' },
    { title: 'Revision', topics: ['Subnetting practice', 'Common interview questions'], difficulty: 'Advanced' },
  ],
  git: [
    { title: 'Git basics', topics: ['init, add, commit', 'Status & log'], difficulty: 'Beginner' },
    { title: 'Branching', topics: ['Branches', 'Merge', 'Conflict resolution'], difficulty: 'Intermediate' },
    { title: 'Collaboration', topics: ['Remotes', 'Pull requests', 'Code review flow'], difficulty: 'Intermediate' },
    { title: 'Advanced Git', topics: ['Rebase', 'Stash', 'Reset vs revert'], difficulty: 'Advanced' },
  ],
};

const genericPlan = (name) => [
  { title: name + ' fundamentals', topics: ['Core concepts', 'Basic problems'], difficulty: 'Beginner' },
  { title: name + ' core practice', topics: ['Applied exercises'], difficulty: 'Intermediate' },
  { title: name + ' applied work', topics: ['Mini project / problem set'], difficulty: 'Intermediate' },
  { title: name + ' revision', topics: ['Interview questions', 'Timed revision'], difficulty: 'Advanced' },
];

const planFor = (id) => TOPIC_PLAN[id] || genericPlan(id);

const PRACTICE_BLOCKS = [
  { title: 'Practice set', topics: ['Mixed problems from this week'], difficulty: 'Beginner' },
  { title: 'Timed problem set', topics: ['30-minute timed drill'], difficulty: 'Intermediate' },
  { title: 'Mock coding round', topics: ['2 problems under interview conditions'], difficulty: 'Intermediate' },
  { title: 'Mock interview and revision', topics: ['Full mock round', 'Weak-topic revision'], difficulty: 'Advanced' },
];

module.exports = { planFor, PRACTICE_BLOCKS };
