const supertest = require('supertest');
const { app, closeDb } = require('../setup/helpers');

const request = supertest(app);

describe('OpenAPI and Swagger UI API', () => {
  afterAll(closeDb);

  test('GET /openapi.json returns valid OpenAPI 3 spec with at least 15 documented operations', async () => {
    const res = await request.get('/api/v1/openapi.json');
    expect(res.status).toBe(200);
    expect(res.body.openapi).toMatch(/^3\./);
    expect(res.body.info.title).toBe('Board Wars API');
    expect(JSON.stringify(res.body)).not.toMatch(/CHANGE_ME|AklatArena|aklat-arena/i);

    const verbs = ['get', 'post', 'put', 'patch', 'delete'];
    const operations = [];
    for (const [routePath, item] of Object.entries(res.body.paths || {})) {
      for (const verb of verbs) {
        if (item[verb]) operations.push({ routePath, verb, op: item[verb] });
      }
    }

    expect(operations.length).toBeGreaterThanOrEqual(15);
    for (const { op } of operations) {
      expect(typeof op.summary).toBe('string');
      expect(op.summary.trim().length).toBeGreaterThan(0);
      expect(Object.keys(op.responses || {}).length).toBeGreaterThan(0);
    }
  });

  test('GET /docs/ serves Swagger UI HTML', async () => {
    const res = await request.get('/api/v1/docs/');
    expect(res.status).toBe(200);
    expect(res.text).toMatch(/swagger/i);
    expect(res.text).toContain('Board Wars API docs');
  });
});
