const { request, closeDb } = require('../setup/helpers');

describe('Auth API', () => {
  afterAll(closeDb);

  const account = {
    school_id: '2099-7101',
    full_name: 'Jest Player',
    email: 'jest.player.7101@boardwars.test',
    password: 'Jest-Pass-2026',
  };

  test('POST /auth/register creates PLAYER account and ignores role override', async () => {
    const res = await request.post('/api/v1/auth/register').send({ ...account, role: 'ADMIN' });
    expect(res.status).toBe(201);
    expect(res.body.user.role).toBe('PLAYER');
    expect(JSON.stringify(res.body)).not.toMatch(/password|\$2[aby]\$/i);
  });

  test('POST /auth/register rejects duplicate school_id and weak passwords', async () => {
    const dup = await request.post('/api/v1/auth/register').send({
      ...account,
      email: 'other.7101@boardwars.test',
    });
    expect(dup.status).toBe(409);
    expect(dup.body.error.code).toBe('SCHOOL_ID_TAKEN');

    const weak = await request.post('/api/v1/auth/register').send({
      school_id: '2099-7102',
      full_name: 'Weak Pass',
      email: 'weak.7102@boardwars.test',
      password: 'abc',
    });
    expect(weak.status).toBe(400);
  });

  test('POST /auth/login issues JWT and gives identical 401 on wrong password or unknown ID', async () => {
    const badPass = await request.post('/api/v1/auth/login').send({
      school_id: account.school_id,
      password: 'Wrong-Password',
    });
    const unknown = await request.post('/api/v1/auth/login').send({
      school_id: '2099-9876',
      password: 'Wrong-Password',
    });
    expect(badPass.status).toBe(401);
    expect(unknown.status).toBe(401);
    expect(badPass.body.error).toEqual(unknown.body.error);

    const ok = await request.post('/api/v1/auth/login').send({
      school_id: account.school_id,
      password: account.password,
    });
    expect(ok.status).toBe(200);
    expect(ok.body.token.split('.')).toHaveLength(3);
  });

  test('GET /auth/me accepts valid JWT and refuses missing, invalid, or X-Demo-User headers', async () => {
    const login = await request.post('/api/v1/auth/login').send({
      school_id: account.school_id,
      password: account.password,
    });

    const me = await request.get('/api/v1/auth/me').set('Authorization', `Bearer ${login.body.token}`);
    expect(me.status).toBe(200);
    expect(me.body.user.school_id).toBe(account.school_id);

    const noToken = await request.get('/api/v1/auth/me');
    const badToken = await request.get('/api/v1/auth/me').set('Authorization', 'Bearer bad.jwt.token');
    const demoHeader = await request.get('/api/v1/auth/me').set('X-Demo-User', '2099-0001');
    expect(noToken.status).toBe(401);
    expect(badToken.status).toBe(401);
    expect(demoHeader.status).toBe(401);
  });
});
