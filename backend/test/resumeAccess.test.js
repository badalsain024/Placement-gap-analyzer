const test = require('node:test');
const assert = require('node:assert/strict');
const Resume = require('../models/Resume');
const { getResume } = require('../controllers/resumeController');
const { protect } = require('../middleware/auth');

test('resume read is scoped to the authenticated user', async (context) => {
  let querySeen;
  context.mock.method(Resume, 'findOne', async (query) => {
    querySeen = query;
    return null;
  });
  const req = {
    params: { resumeId: '64b000000000000000000001' },
    user: { _id: 'authenticated-student-id' },
  };
  const res = {
    statusCode: 200,
    status(code) { this.statusCode = code; return this; },
    json(body) { this.body = body; return this; },
  };

  await getResume(req, res, (error) => { throw error; });
  assert.deepEqual(querySeen, { _id: req.params.resumeId, user: req.user._id });
  assert.equal(res.statusCode, 404);
  assert.equal(res.body.message, 'Resume not found.');
});

test('resume auth middleware rejects missing bearer credentials', async () => {
  const res = {
    statusCode: 200,
    status(code) { this.statusCode = code; return this; },
    json(body) { this.body = body; return this; },
  };
  await protect({ headers: {} }, res, () => assert.fail('Unauthenticated request passed protection.'));
  assert.equal(res.statusCode, 401);
});
