jest.mock('../../src/models', () => ({
  sequelize: {
    transaction: jest.fn((fn) => fn({ LOCK: { UPDATE: 'UPDATE' } })),
  },
}));
jest.mock('../../src/services/session.service');
jest.mock('../../src/repositories/game-session.repository');
jest.mock('../../src/repositories/question.repository');
jest.mock('../../src/repositories/session-player.repository');
jest.mock('../../src/repositories/answer.repository');

const sessionService = require('../../src/services/session.service');
const sessionRepository = require('../../src/repositories/game-session.repository');
const questionRepository = require('../../src/repositories/question.repository');
const playerRepository = require('../../src/repositories/session-player.repository');
const answerRepository = require('../../src/repositories/answer.repository');
const gameplayService = require('../../src/services/gameplay.service');

describe('gameplay.service', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('getCurrentQuestion omits correct_index from payload', async () => {
    sessionService.findOrFail.mockResolvedValue({
      join_code: '123456',
      status: 'active',
      current_round: 1,
      current_question_id: 10,
    });
    questionRepository.findById.mockResolvedValue({
      question_id: 10,
      text: 'What is HTTP?',
      type: 'multiple_choice',
      correct_index: 0,
      time_limit_sec: 30,
      order_index: 1,
      choices: [
        { choice_id: 101, choice_index: 0, choice_text: 'Protocol' },
        { choice_id: 102, choice_index: 1, choice_text: 'Database' },
      ],
    });

    const res = await gameplayService.getCurrentQuestion('123456');
    expect(res.question.correct_index).toBeUndefined();
    expect(res.question.choices).toHaveLength(2);
  });

  test('submitAnswer unlocks movement on right choice and rejects duplicate answers', async () => {
    sessionRepository.findByCode.mockResolvedValue({
      session_id: 5,
      status: 'active',
      current_round: 2,
      current_question_id: 10,
    });
    const player = {
      session_player_id: 7,
      correct_answers: 1,
      wrong_answers: 0,
      movement_available: false,
      finished: false,
    };
    playerRepository.findBySessionAndUser.mockResolvedValue(player);
    answerRepository.findByPlayerAndRound.mockResolvedValueOnce(null);
    questionRepository.findById.mockResolvedValue({
      question_id: 10,
      correct_index: 0,
      choices: [{ choice_id: 101, choice_index: 0 }, { choice_id: 102, choice_index: 1 }],
    });
    answerRepository.create.mockResolvedValue({ answer_id: 55, round_number: 2, is_correct: true });
    playerRepository.update.mockResolvedValue({
      ...player,
      correct_answers: 2,
      movement_available: true,
    });

    const res = await gameplayService.submitAnswer('123456', 101, { user_id: 2 });
    expect(res.is_correct).toBe(true);
    expect(res.movement_available).toBe(true);

    answerRepository.findByPlayerAndRound.mockResolvedValueOnce({ answer_id: 55 });
    await expect(gameplayService.submitAnswer('123456', 101, { user_id: 2 })).rejects.toMatchObject({
      status: 409,
      code: 'ALREADY_ANSWERED',
    });
  });

  test('movePawn blocks occupied squares, checks bounds, and marks completion at opposite edge', async () => {
    const session = { session_id: 5, status: 'active', winner_team: null };
    sessionRepository.findByCode.mockResolvedValue(session);

    playerRepository.findBySessionAndUser.mockResolvedValueOnce({
      session_player_id: 7,
      team_color: 'RED',
      row_position: 15,
      column_position: 1,
      movement_available: true,
      finished: false,
    });
    await expect(gameplayService.movePawn('123456', 'down', { user_id: 2 })).rejects.toMatchObject({
      status: 400,
      code: 'OUT_OF_BOUNDS',
    });

    playerRepository.findBySessionAndUser.mockResolvedValueOnce({
      session_player_id: 7,
      team_color: 'RED',
      row_position: 2,
      column_position: 1,
      movement_available: true,
      finished: false,
    });
    playerRepository.findByPosition.mockResolvedValueOnce({ session_player_id: 8 });
    await expect(gameplayService.movePawn('123456', 'up', { user_id: 2 })).rejects.toMatchObject({
      status: 409,
      code: 'SQUARE_OCCUPIED',
    });

    playerRepository.findBySessionAndUser.mockResolvedValueOnce({
      session_player_id: 7,
      nickname: 'Winner',
      team_color: 'RED',
      row_position: 2,
      column_position: 1,
      movement_available: true,
      finished: false,
    });
    playerRepository.findByPosition.mockResolvedValueOnce(null);
    playerRepository.update.mockImplementation((p, changes) => ({ ...p, ...changes }));
    playerRepository.countUnfinishedByTeam.mockResolvedValue(0);

    const moved = await gameplayService.movePawn('123456', 'up', { user_id: 2 });
    expect(moved.finished).toBe(true);
    expect(moved.row_position).toBe(1);
    expect(moved.winner_team).toBe('RED');
  });
});
