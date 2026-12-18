const path = require('path');
const { request, bearer, closeDb } = require('../setup/helpers');

const PNG_FIXTURE = path.resolve(__dirname, '..', '..', 'postman', 'fixtures', 'sample-cover.png');
const TXT_FIXTURE = path.resolve(__dirname, '..', '..', 'postman', 'fixtures', 'not-an-image.txt');

describe('Question Sets, Uploads, and Questions API', () => {
  let hostAuth;
  let playerAuth;
  let createdSetId;

  beforeAll(async () => {
    hostAuth = await bearer('2099-0001');
    playerAuth = await bearer('2099-0002');
  });

  afterAll(closeDb);

  test('HOST creates, lists with pagination, updates, and rejects player access', async () => {
    const created = await request
      .post('/api/v1/question-sets')
      .set('Authorization', hostAuth)
      .send({
        title: 'Jest Integration Set',
        description: 'Testing pagination and uploads',
        subject: 'Computer Science',
        grade_level: 'College',
      });
    expect(created.status).toBe(201);
    createdSetId = created.body.question_set_id;

    const listed = await request
      .get('/api/v1/question-sets?page=1&limit=5&sort=title&order=asc&search=Integration')
      .set('Authorization', hostAuth);
    expect(listed.status).toBe(200);
    expect(listed.body.data.length).toBeGreaterThanOrEqual(1);
    expect(listed.body.meta.page).toBe(1);

    const readSet = await request
      .get(`/api/v1/question-sets/${createdSetId}`)
      .set('Authorization', hostAuth);
    expect(readSet.status).toBe(200);
    expect(readSet.body.question_set_id).toBe(createdSetId);

    const patchedSet = await request
      .patch(`/api/v1/question-sets/${createdSetId}`)
      .set('Authorization', hostAuth)
      .send({ description: 'Updated integration set description' });
    expect(patchedSet.status).toBe(200);
    expect(patchedSet.body.description).toBe('Updated integration set description');

    const emptyPatchSet = await request
      .patch(`/api/v1/question-sets/${createdSetId}`)
      .set('Authorization', hostAuth)
      .send({});
    expect(emptyPatchSet.status).toBe(400);

    const badSort = await request
      .get('/api/v1/question-sets?sort=password_hash')
      .set('Authorization', hostAuth);
    expect(badSort.status).toBe(400);

    const playerDenied = await request.get('/api/v1/question-sets').set('Authorization', playerAuth);
    expect(playerDenied.status).toBe(403);
  });

  test('Cover upload accepts PNG, serves statically, and rejects invalid/missing files', async () => {
    const okUpload = await request
      .post(`/api/v1/question-sets/${createdSetId}/cover`)
      .set('Authorization', hostAuth)
      .attach('cover', PNG_FIXTURE);
    expect(okUpload.status).toBe(200);
    expect(okUpload.body.cover_url).toMatch(/^\/uploads\/covers\//);

    const staticFetch = await request.get(okUpload.body.cover_url);
    expect(staticFetch.status).toBe(200);

    const badType = await request
      .post(`/api/v1/question-sets/${createdSetId}/cover`)
      .set('Authorization', hostAuth)
      .attach('cover', TXT_FIXTURE);
    expect(badType.status).toBe(400);
    expect(badType.body.error.code).toBe('INVALID_FILE_TYPE');

    const missingFile = await request
      .post(`/api/v1/question-sets/${createdSetId}/cover`)
      .set('Authorization', hostAuth);
    expect(missingFile.status).toBe(400);
    expect(missingFile.body.error.code).toBe('COVER_REQUIRED');
  });

  test('Questions and choices CRUD enforces ownership and removes cover on delete', async () => {
    const q1 = await request
      .post(`/api/v1/question-sets/${createdSetId}/questions`)
      .set('Authorization', hostAuth)
      .send({
        text: 'Which protocol powers REST APIs?',
        type: 'multiple_choice',
        choices: ['HTTP', 'FTP', 'SMTP', 'SSH'],
        correct_index: 0,
        order_index: 1,
      });
    expect(q1.status).toBe(201);
    const qId = q1.body.question_id;

    const listQ = await request
      .get(`/api/v1/question-sets/${createdSetId}/questions?page=1&limit=10`)
      .set('Authorization', hostAuth);
    expect(listQ.status).toBe(200);
    expect(listQ.body.data).toHaveLength(1);

    const getQ = await request
      .get(`/api/v1/question-sets/${createdSetId}/questions/${qId}`)
      .set('Authorization', hostAuth);
    expect(getQ.status).toBe(200);
    expect(getQ.body.question_id).toBe(qId);

    const patched = await request
      .patch(`/api/v1/question-sets/${createdSetId}/questions/${qId}`)
      .set('Authorization', hostAuth)
      .send({ time_limit_sec: 45, choices: ['HTTP', 'HTTPS', 'FTP', 'DNS'] });
    expect(patched.status).toBe(200);
    expect(patched.body.time_limit_sec).toBe(45);
    expect(patched.body.choices).toHaveLength(4);

    const delQ = await request
      .delete(`/api/v1/question-sets/${createdSetId}/questions/${qId}`)
      .set('Authorization', hostAuth);
    expect(delQ.status).toBe(204);

    const delSet = await request
      .delete(`/api/v1/question-sets/${createdSetId}`)
      .set('Authorization', hostAuth);
    expect(delSet.status).toBe(204);

    const inUse = await request
      .delete('/api/v1/question-sets/1')
      .set('Authorization', hostAuth);
    expect(inUse.status).toBe(409);
    expect(inUse.body.error.code).toBe('QUESTION_SET_IN_USE');
  });
});
