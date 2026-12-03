const supertest = require('supertest');
const app = require('../../src/app');
const { sequelize } = require('../../src/models');

const DEMO_PASSWORD = 'Postman-Pass-2026';
const request = supertest(app);

async function bearer(schoolId, password = DEMO_PASSWORD) {
  const res = await request.post('/api/v1/auth/login').send({ school_id: schoolId, password });
  if (res.status !== 200) {
    throw new Error(`Login failed for ${schoolId}: ${res.status} ${JSON.stringify(res.body)}`);
  }
  return `Bearer ${res.body.token}`;
}

async function closeDb() {
  await sequelize.close();
}

module.exports = { app, request, bearer, closeDb, DEMO_PASSWORD };
