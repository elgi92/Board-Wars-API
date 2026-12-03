const supertest = require('supertest');
const env = require('../../src/config/env');
const { app, closeDb } = require('../setup/helpers');

const request = supertest(app);

describe('Hub Contract and CORS API', () => {
  afterAll(closeDb);

  test('GET /health returns 200 and database up', async () => {
    const res = await request.get('/api/v1/health');
    expect(res.status).toBe(200);
    expect(res.body.database).toBe('up');
    expect(res.body.status).toBe('ok');
  });

  test('GET /game-info describes Board Wars build', async () => {
    const res = await request.get('/api/v1/game-info');
    expect(res.status).toBe(200);
    expect(res.body.slug).toBe('board-wars');
    expect(res.body.developer).toBe('elgi92');
  });

  test('Unknown route answers 404 in shared error format', async () => {
    const res = await request.get('/api/v1/no-such-route');
    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('NOT_FOUND');
  });

  test('GET /results requires X-Hub-Key and supports ?since=', async () => {
    const unauthorized = await request.get('/api/v1/results');
    expect(unauthorized.status).toBe(401);

    const ok = await request.get('/api/v1/results').set('X-Hub-Key', env.hubApiKey);
    expect(ok.status).toBe(200);
    expect(ok.body.game).toBe('board-wars');
    expect(ok.body.results.length).toBeGreaterThanOrEqual(1);

    const future = await request
      .get('/api/v1/results?since=2999-01-01T00:00:00Z')
      .set('X-Hub-Key', env.hubApiKey);
    expect(future.status).toBe(200);
    expect(future.body.results).toEqual([]);

    const bad = await request.get('/api/v1/results?since=invalid-date').set('X-Hub-Key', env.hubApiKey);
    expect(bad.status).toBe(400);
  });

  test('CORS allows listed origins and rejects unlisted origins', async () => {
    const allowedOrigin = env.corsOrigins[0];
    const allowedRes = await request
      .options('/api/v1/health')
      .set('Origin', allowedOrigin)
      .set('Access-Control-Request-Method', 'GET');
    expect(allowedRes.headers['access-control-allow-origin']).toBe(allowedOrigin);

    const blockedRes = await request
      .options('/api/v1/health')
      .set('Origin', 'http://not-allowed.test')
      .set('Access-Control-Request-Method', 'GET');
    expect(blockedRes.headers['access-control-allow-origin']).toBeUndefined();
  });
});
