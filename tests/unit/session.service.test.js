jest.mock('../../src/models', () => ({
  sequelize: {
    transaction: jest.fn((fn) => fn({ LOCK: { UPDATE: 'UPDATE' } })),
  },
}));
jest.mock('../../src/repositories/question-set.repository');
jest.mock('../../src/repositories/question.repository');
jest.mock('../../src/repositories/game-session.repository');

const questionSetRepository = require('../../src/repositories/question-set.repository');
const questionRepository = require('../../src/repositories/question.repository');
const sessionRepository = require('../../src/repositories/game-session.repository');
const sessionService = require('../../src/services/session.service');

describe('session.service', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('create enforces question set existence/ownership and retries join code conflicts', async () => {
    questionSetRepository.findById.mockResolvedValueOnce(null);
    await expect(sessionService.create(999, { user_id: 1, role: 'HOST' })).rejects.toMatchObject({
      status: 404,
      code: 'QUESTION_SET_NOT_FOUND',
    });

    questionSetRepository.findById.mockResolvedValueOnce({ question_set_id: 1, host_id: 2 });
    await expect(sessionService.create(1, { user_id: 1, role: 'HOST' })).rejects.toMatchObject({
      status: 403,
      code: 'FORBIDDEN',
    });

    questionSetRepository.findById.mockResolvedValue({ question_set_id: 1, host_id: 1 });
    const collision = { parent: { constraint: 'uq_game_sessions_join_code', code: '23505' }, name: 'SequelizeUniqueConstraintError' };
    const { UniqueConstraintError } = jest.requireActual('sequelize');
    const dupErr = Object.assign(new UniqueConstraintError({}), collision);
    sessionRepository.create.mockRejectedValue(dupErr);

    await expect(sessionService.create(1, { user_id: 1, role: 'HOST' })).rejects.toThrow(
      'Could not find a free join code after 5 attempts.'
    );
    expect(sessionRepository.create).toHaveBeenCalledTimes(5);
  });

  test('changeStatus validates ownership and allowed status transitions', async () => {
    sessionRepository.findByCode.mockResolvedValueOnce({ session_id: 1, host_id: 2, status: 'waiting' });
    await expect(sessionService.changeStatus('123456', 'active', { user_id: 1, role: 'HOST' })).rejects.toMatchObject({
      status: 403,
      code: 'FORBIDDEN',
    });

    sessionRepository.findByCode.mockResolvedValueOnce({ session_id: 1, host_id: 1, status: 'finished' });
    await expect(sessionService.changeStatus('123456', 'active', { user_id: 1, role: 'HOST' })).rejects.toMatchObject({
      status: 409,
      code: 'INVALID_STATUS_CHANGE',
    });
  });

  test('nextRound enforces active session, non-empty set, and end-of-questions boundary', async () => {
    sessionRepository.findByCode.mockResolvedValueOnce({ session_id: 1, host_id: 2, status: 'active' });
    await expect(sessionService.nextRound('123456', { user_id: 1, role: 'HOST' })).rejects.toMatchObject({
      status: 403,
      code: 'FORBIDDEN',
    });

    sessionRepository.findByCode.mockResolvedValueOnce({ session_id: 1, host_id: 1, status: 'waiting' });
    await expect(sessionService.nextRound('123456', { user_id: 1, role: 'HOST' })).rejects.toMatchObject({
      status: 409,
      code: 'SESSION_NOT_ACTIVE',
    });

    sessionRepository.findByCode.mockResolvedValueOnce({
      session_id: 1,
      host_id: 1,
      question_set_id: 1,
      status: 'active',
    });
    questionRepository.findAllBySet.mockResolvedValueOnce([]);
    await expect(sessionService.nextRound('123456', { user_id: 1, role: 'HOST' })).rejects.toMatchObject({
      status: 409,
      code: 'NO_QUESTIONS',
    });

    sessionRepository.findByCode.mockResolvedValueOnce({
      session_id: 1,
      host_id: 1,
      question_set_id: 1,
      status: 'active',
      current_round: 1,
      current_question_id: 10,
    });
    questionRepository.findAllBySet.mockResolvedValueOnce([{ question_id: 10 }]);
    await expect(sessionService.nextRound('123456', { user_id: 1, role: 'HOST' })).rejects.toMatchObject({
      status: 409,
      code: 'NO_MORE_QUESTIONS',
    });
  });
});
