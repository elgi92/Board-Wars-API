const env = require('../../src/config/env');
const { request, bearer, closeDb } = require('../setup/helpers');

describe('Sessions and Gameplay API', () => {
  let hostAuth;
  let player1Auth;
  let player2Auth;
  let player3Auth;
  let joinCode;
  let p1Info;
  let p2Info;
  let p3Info;

  beforeAll(async () => {
    hostAuth = await bearer('2099-0001');

    const accounts = [
      { school_id: '2099-8101', full_name: 'Gameplay Player 1', email: 'gp1.8101@boardwars.test' },
      { school_id: '2099-8102', full_name: 'Gameplay Player 2', email: 'gp2.8102@boardwars.test' },
      { school_id: '2099-8103', full_name: 'Gameplay Player 3', email: 'gp3.8103@boardwars.test' },
    ];
    for (const acc of accounts) {
      const reg = await request.post('/api/v1/auth/register').send({
        ...acc,
        password: 'Gameplay-Pass-2026',
      });
      expect(reg.status).toBe(201);
    }

    player1Auth = await bearer('2099-8101', 'Gameplay-Pass-2026');
    player2Auth = await bearer('2099-8102', 'Gameplay-Pass-2026');
    player3Auth = await bearer('2099-8103', 'Gameplay-Pass-2026');
  });

  afterAll(closeDb);

  test('Player join assigns balanced Red vs Blue teams, rolls back nickname conflict, and allows rejoin', async () => {
    const created = await request
      .post('/api/v1/sessions')
      .set('Authorization', hostAuth)
      .send({ question_set_id: 1 });
    expect(created.status).toBe(201);
    joinCode = created.body.join_code;

    const p1 = await request
      .post(`/api/v1/sessions/${joinCode}/players`)
      .set('Authorization', player1Auth)
      .send({ nickname: 'JestTeamOne' });
    expect(p1.status).toBe(201);
    expect(['RED', 'BLUE']).toContain(p1.body.team_color);
    p1Info = p1.body;

    const dupNick = await request
      .post(`/api/v1/sessions/${joinCode}/players`)
      .set('Authorization', player2Auth)
      .send({ nickname: 'JestTeamOne' });
    expect(dupNick.status).toBe(409);
    expect(dupNick.body.error.code).toBe('NICKNAME_TAKEN');

    const p2 = await request
      .post(`/api/v1/sessions/${joinCode}/players`)
      .set('Authorization', player2Auth)
      .send({ nickname: 'JestTeamTwo' });
    expect(p2.status).toBe(201);
    expect(p2.body.team_color).not.toBe(p1Info.team_color);
    p2Info = p2.body;

    const p3 = await request
      .post(`/api/v1/sessions/${joinCode}/players`)
      .set('Authorization', player3Auth)
      .send({ nickname: 'JestBlocker' });
    expect(p3.status).toBe(201);
    expect(p3.body.column_position).toBe(2);
    p3Info = p3.body;

    const rejoin = await request
      .post(`/api/v1/sessions/${joinCode}/players`)
      .set('Authorization', player1Auth)
      .send({ nickname: 'Ignored' });
    expect(rejoin.status).toBe(200);
    expect(rejoin.body.rejoined).toBe(true);
    expect(rejoin.body.team_color).toBe(p1Info.team_color);
  });

  test('Full game loop plays 14 rounds to opposing edge and appears in /results', async () => {
    const activate = await request
      .patch(`/api/v1/sessions/${joinCode}`)
      .set('Authorization', hostAuth)
      .send({ status: 'active' });
    expect(activate.status).toBe(200);

    const forwardDir = p1Info.team_color === 'RED' ? 'up' : 'down';
    const p2ForwardDir = p1Info.team_color === 'RED' ? 'down' : 'up';
    const goalRow = p1Info.team_color === 'RED' ? 1 : 15;
    expect(p2Info.team_color).not.toBe(p1Info.team_color);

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
        // Player 3 is at column 2 on the same row as either player 1 or player 2 (at column 1).
        expect(p3Info.column_position).toBe(2);
        const blockerAns = await request
          .post(`/api/v1/sessions/${joinCode}/answers`)
          .set('Authorization', player3Auth)
          .send({ choice_id: rightChoiceId });
        expect(blockerAns.status).toBe(201);

        const blocked = await request
          .post(`/api/v1/sessions/${joinCode}/moves`)
          .set('Authorization', player3Auth)
          .send({ direction: 'left' });
        expect(blocked.status).toBe(409);
        expect(blocked.body.error.code).toBe('SQUARE_OCCUPIED');
      }

      const moveRes = await request
        .post(`/api/v1/sessions/${joinCode}/moves`)
        .set('Authorization', player1Auth)
        .send({ direction: forwardDir });
      expect(moveRes.status).toBe(200);

      // Clear player 2 off column 1 over rounds 1-2 so player 1's finish square at goalRow is vacant.
      if (round === 1 || round === 2) {
        const p2Ans = await request
          .post(`/api/v1/sessions/${joinCode}/answers`)
          .set('Authorization', player2Auth)
          .send({ choice_id: rightChoiceId });
        expect(p2Ans.status).toBe(201);

        const p2Move = await request
          .post(`/api/v1/sessions/${joinCode}/moves`)
          .set('Authorization', player2Auth)
          .send({ direction: round === 1 ? p2ForwardDir : 'right' });
        expect(p2Move.status).toBe(200);
      }

      if (round === 14) {
        expect(moveRes.body.finished).toBe(true);
        expect(moveRes.body.row_position).toBe(goalRow);
      }
    }

    const closeRes = await request
      .patch(`/api/v1/sessions/${joinCode}`)
      .set('Authorization', hostAuth)
      .send({ status: 'finished' });
    expect(closeRes.status).toBe(200);

    const sessionRes = await request.get(`/api/v1/sessions/${joinCode}`);
    expect(sessionRes.status).toBe(200);
    expect(sessionRes.body.status).toBe('finished');

    const missingSession = await request.get('/api/v1/sessions/999999');
    expect(missingSession.status).toBe(404);

    const playersRes = await request.get(`/api/v1/sessions/${joinCode}/players?page=1&limit=10&sort=nickname&order=asc`);
    expect(playersRes.status).toBe(200);
    expect(playersRes.body.data).toHaveLength(3);
    expect(playersRes.body.meta.total).toBe(3);

    const badSortPlayers = await request.get(`/api/v1/sessions/${joinCode}/players?sort=password_hash`);
    expect(badSortPlayers.status).toBe(400);

    const results = await request.get('/api/v1/results').set('X-Hub-Key', env.hubApiKey);
    expect(results.status).toBe(200);
    const game = results.body.results.find((g) => g.session_code === joinCode);
    expect(game).toBeDefined();
    expect(game.players.some((p) => p.nickname === 'JestTeamOne' && p.completed === true)).toBe(true);
  });
});
