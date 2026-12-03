jest.mock('../../src/repositories/results.repository');

const resultsRepository = require('../../src/repositories/results.repository');
const { rankPlayers, listFinishedGames } = require('../../src/services/results.service');

describe('results.service', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('rankPlayers handles ties and leaves incomplete players unranked', () => {
    const ranked = rankPlayers([
      { school_id: '2099-0004', nickname: 'Delta', score: 10, completed: false },
      { school_id: '2099-0002', nickname: 'Bravo', score: 14, completed: true },
      { school_id: '2099-0001', nickname: 'Alpha', score: 14, completed: true },
      { school_id: '2099-0003', nickname: 'Charlie', score: 12, completed: true },
    ]);

    expect(ranked.map((p) => [p.nickname, p.rank])).toEqual([
      ['Alpha', 1],
      ['Bravo', 1],
      ['Charlie', 3],
      ['Delta', null],
    ]);
  });

  test('listFinishedGames groups sessions oldest first with top-3 podium', async () => {
    resultsRepository.findFinishedGamePlayers.mockResolvedValue([
      {
        session_code: '654321',
        started_at: '2026-10-16T08:00:00.000Z',
        ended_at: '2026-10-16T08:15:00.000Z',
        school_id: '2099-0002',
        nickname: 'LaterWinner',
        score: 14,
        completed: true,
      },
      {
        session_code: '123456',
        started_at: '2026-10-15T08:00:00.000Z',
        ended_at: '2026-10-15T08:10:00.000Z',
        school_id: '2099-0003',
        nickname: 'First',
        score: 14,
        completed: true,
      },
      {
        session_code: '123456',
        started_at: '2026-10-15T08:00:00.000Z',
        ended_at: '2026-10-15T08:10:00.000Z',
        school_id: '2099-0004',
        nickname: 'Runner',
        score: 5,
        completed: false,
      },
    ]);

    const games = await listFinishedGames(null);
    expect(games).toHaveLength(2);
    expect(games[0].session_code).toBe('123456');
    expect(games[0].podium).toEqual([
      { rank: 1, school_id: '2099-0003', nickname: 'First', score: 14 },
    ]);
    expect(games[1].session_code).toBe('654321');
  });
});
