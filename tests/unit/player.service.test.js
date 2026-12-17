jest.mock('../../src/models', () => ({
  sequelize: {
    transaction: jest.fn((fn) => fn({ LOCK: { UPDATE: 'UPDATE' } })),
  },
}));
jest.mock('../../src/repositories/game-session.repository');
jest.mock('../../src/repositories/seat.repository');
jest.mock('../../src/repositories/session-player.repository');

const sessionRepository = require('../../src/repositories/game-session.repository');
const seatRepository = require('../../src/repositories/seat.repository');
const playerRepository = require('../../src/repositories/session-player.repository');
const playerService = require('../../src/services/player.service');

describe('player.service', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  test('chooseBalancedTeam balances RED and BLUE and randomizes ties', () => {
    jest.spyOn(Math, 'random').mockReturnValueOnce(0.2).mockReturnValueOnce(0.8);
    expect(playerService.chooseBalancedTeam(0, 0)).toBe('RED');
    expect(playerService.chooseBalancedTeam(2, 2)).toBe('BLUE');

    expect(playerService.chooseBalancedTeam(1, 0)).toBe('BLUE');
    expect(playerService.chooseBalancedTeam(0, 1)).toBe('RED');
    expect(playerService.chooseBalancedTeam(15, 14)).toBe('BLUE');
    expect(playerService.chooseBalancedTeam(14, 15)).toBe('RED');
  });

  test('join assigns balanced opposite teams and starting rows on consecutive joins', async () => {
    sessionRepository.findByCode.mockResolvedValue({ session_id: 9, status: 'waiting' });
    seatRepository.findByGameUser.mockResolvedValue(null);
    seatRepository.countByGame.mockResolvedValueOnce(0).mockResolvedValueOnce(1);
    seatRepository.create.mockImplementation((data) => Promise.resolve({ seat_id: data.seat_number, ...data }));
    playerRepository.countBySessionAndTeam
      .mockResolvedValueOnce(0)
      .mockResolvedValueOnce(0)
      .mockResolvedValueOnce(1)
      .mockResolvedValueOnce(0);
    playerRepository.create.mockImplementation((data) => Promise.resolve({ session_player_id: data.seat_id, ...data }));

    jest.spyOn(Math, 'random').mockReturnValue(0.1);
    const first = await playerService.join('123456', 'First', { user_id: 1 });
    expect(first.player.team_color).toBe('RED');
    expect(first.player.row_position).toBe(15);
    expect(first.player.column_position).toBe(1);

    const second = await playerService.join('123456', 'Second', { user_id: 2 });
    expect(second.player.team_color).toBe('BLUE');
    expect(second.player.row_position).toBe(1);
    expect(second.player.column_position).toBe(1);
  });
});
