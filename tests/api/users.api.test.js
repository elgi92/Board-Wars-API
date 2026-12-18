const { User } = require('../../src/models');
const password = require('../../src/security/password');
const { request, bearer, closeDb } = require('../setup/helpers');

describe('Admin Users and Role Promotion API', () => {
  let adminAuth;
  let hostAuth;
  let playerAuth;
  let adminUserId;
  let targetPlayerId;
  const adminSchoolId = '2099-9000';
  const adminPass = 'Admin-Pass-2026!';

  beforeAll(async () => {
    const [admin] = await User.findOrCreate({
      where: { school_id: adminSchoolId },
      defaults: {
        full_name: 'Test Admin',
        email: 'admin.9000@boardwars.test',
        role: 'ADMIN',
        password_hash: await password.hash(adminPass),
      },
    });
    adminUserId = admin.user_id;
    adminAuth = await bearer(adminSchoolId, adminPass);
    hostAuth = await bearer('2099-0001');
    playerAuth = await bearer('2099-0002');

    const reg = await request.post('/api/v1/auth/register').send({
      school_id: '2099-9001',
      full_name: 'Promotable Player',
      email: 'promo.9001@boardwars.test',
      password: 'Player-Pass-2026',
    });
    expect(reg.status).toBe(201);
    targetPlayerId = reg.body.user.user_id;
  });

  afterAll(closeDb);

  test('GET /users is restricted to ADMIN and supports school_id and role filters', async () => {
    const unauth = await request.get('/api/v1/users');
    expect(unauth.status).toBe(401);

    const asPlayer = await request.get('/api/v1/users').set('Authorization', playerAuth);
    expect(asPlayer.status).toBe(403);

    const asHost = await request.get('/api/v1/users').set('Authorization', hostAuth);
    expect(asHost.status).toBe(403);

    const all = await request.get('/api/v1/users').set('Authorization', adminAuth);
    expect(all.status).toBe(200);
    expect(all.body.users.length).toBeGreaterThanOrEqual(3);
    expect(JSON.stringify(all.body)).not.toMatch(/password_hash|\$2[aby]\$/i);

    const filtered = await request
      .get('/api/v1/users?school_id=2099-9001&role=PLAYER')
      .set('Authorization', adminAuth);
    expect(filtered.status).toBe(200);
    expect(filtered.body.users).toHaveLength(1);
    expect(filtered.body.users[0].user_id).toBe(targetPlayerId);

    const badQuery = await request
      .get('/api/v1/users?role=SUPERUSER')
      .set('Authorization', adminAuth);
    expect(badQuery.status).toBe(400);
  });

  test('PATCH /users/:id/role promotes PLAYER to HOST and rejects invalid requests', async () => {
    const asHost = await request
      .patch(`/api/v1/users/${targetPlayerId}/role`)
      .set('Authorization', hostAuth)
      .send({ role: 'HOST' });
    expect(asHost.status).toBe(403);

    const missing = await request
      .patch('/api/v1/users/999999/role')
      .set('Authorization', adminAuth)
      .send({ role: 'HOST' });
    expect(missing.status).toBe(404);
    expect(missing.body.error.code).toBe('USER_NOT_FOUND');

    const badRole = await request
      .patch(`/api/v1/users/${targetPlayerId}/role`)
      .set('Authorization', adminAuth)
      .send({ role: 'OWNER' });
    expect(badRole.status).toBe(400);

    const selfDemote = await request
      .patch(`/api/v1/users/${adminUserId}/role`)
      .set('Authorization', adminAuth)
      .send({ role: 'PLAYER' });
    expect(selfDemote.status).toBe(409);
    expect(selfDemote.body.error.code).toBe('CANNOT_DEMOTE_SELF');

    const promoted = await request
      .patch(`/api/v1/users/${targetPlayerId}/role`)
      .set('Authorization', adminAuth)
      .send({ role: 'HOST' });
    expect(promoted.status).toBe(200);
    expect(promoted.body.user.role).toBe('HOST');

    const promotedAuth = await bearer('2099-9001', 'Player-Pass-2026');
    const hostSets = await request.get('/api/v1/question-sets').set('Authorization', promotedAuth);
    expect(hostSets.status).toBe(200);
  });
});
