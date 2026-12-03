const env = require('../../src/config/env');
const { request, bearer, closeDb } = require('../setup/helpers');

describe('Sessions and Gameplay API', () => {
  let hostAuth;
  let player1Auth;
  let player2Auth;
  let joinCode;

  beforeAll(async () => {
    hostAuth = await bearer('2099-0001');

    const reg1 = await request.post('/api/v1/auth/register').send({
      school_id: '2099-8101',
      full_name: 'Gameplay Player 1',
      email: 'gp1.8101@boardwars.test',
      password: 'Gameplay-Pass-2026',
    });
    expect(reg1.status).toBe(201);

    const reg2 = await request.post('/api/v1/auth/register').send({
      school_id: '2099-8102',
      full_name: 'Gameplay Player 2',
      email: 'gp2.8102@boardwars.test',
      password: 'Gameplay-Pass-2026',
    });
    expect(reg2.status).toBe(201);

    player1Auth = await bearer('2099-8101', 'Gameplay-Pass-2026');
    player2Auth = await bearer('2099-8102', 'Gameplay-Pass-2026');
  });

  afterAll(closeDb);

  test('Player join rolls back seat cleanly on nickname conflict and allows rejoin', async () => {
    const created = await request
      .post('/api/v1/sessions')
      .set('Authorization', hostAuth)
      .send({ question_set_id: 1 });
    expect(created.status).toBe(201);
    joinCode = created.body.join_code;

    const p1 = await request
      .post(`/api/v1/sessions/${joinCode}/players`)
      .set('Authorization', player1Auth)
      .send({ nickname: 'JestRedOne' });
    expect(p1.status).toBe(201);

    const dupNick = await request
      .post(`/api/v1/sessions/${joinCode}/players`)
      .set('Authorization', player2Auth)
      .send({ nickname: 'JestRedOne' });
    expect(dupNick.status).toBe(409);
    expect(dupNick.body.error.code).toBe('NICKNAME_TAKEN');

    const p2 = await request
      .post(`/api/v1/sessions/${joinCode}/players`)
      .set('Authorization', player2Auth)
      .send({ nickname: 'JestRedTwo' });
    expect(p2.status).toBe(201);

    const rejoin = await request
      .post(`/api/v1/sessions/${joinCode}/players`)
      .set('Authorization', player1Auth)
      .send({ nickname: 'Ignored' });
    expect(rejoin.status).toBe(200);
    expect(rejoin.body.rejoined).toBe(true);
  });

  test('Full game loop plays 14 rounds to opposing edge and appears in /results', async () => {
    const activate = await request
      .patch(`/api/v1/sessions/${joinCode}`)
      .set('Authorization', hostAuth)
      .send({ status: 'active' });
    expect(activate.status).toBe(200);

    for (let round = 1; round <= 14; round += 1) {
      if (round > 1) {
        const nextRes = await request
          .post(`/api/v1/sessions/${joinCode}/next-round`)
          .set('Authorization', hostAuth);
        expect(nextRes.status).toBe(200);
      }

      const qRes = await request
        .get(`/api/v1/sessions/${joinCode}/current-question`)
        .set('Authorization', player1Auth);
      expect(qRes.status).toBe(200);
      expect(qRes.body.question.correct_index).toBeUndefined();

      const rightChoiceId = qRes.body.question.choices[0].choice_id;
      const ansRes = await request
        .post(`/api/v1/sessions/${joinCode}/answers`)
        .set('Authorization', player1Auth)
        .send({ choice_id: rightChoiceId });
      expect(ansRes.status).toBe(201);
      expect(ansRes.body.is_correct).toBe(true);

      if (round === 1) {
        const blocked = await request
          .post(`/api/v1/sessions/${joinCode}/moves`)
          .set('Authorization', player1Auth)
          .send({ direction: 'right' });
        expect(blocked.status).toBe(409);
        expect(blocked.body.error.code).toBe('SQUARE_OCCUPIED');
      }

      const moveRes = await request
        .post(`/api/v1/sessions/${joinCode}/moves`)
        .set('Authorization', player1Auth)
        .send({ direction: 'up' });
      expect(moveRes.status).toBe(200);

      if (round === 14) {
        expect(moveRes.body.finished).toBe(true);
        expect(moveRes.body.row_position).toBe(1);
      }
    }

    const closeRes = await request
      .patch(`/api/v1/sessions/${joinCode}`)
      .set('Authorization', hostAuth)
      .send({ status: 'finished' });
    expect(closeRes.status).toBe(200);

    const results = await request.get('/api/v1/results').set('X-Hub-Key', env.hubApiKey);
    expect(results.status).toBe(200);
    const game = results.body.results.find((g) => g.session_code === joinCode);
    expect(game).toBeDefined();
    expect(game.players.some((p) => p.nickname === 'JestRedOne' && p.completed === true)).toBe(true);
  });
});
