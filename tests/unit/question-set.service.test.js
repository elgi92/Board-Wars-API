jest.mock('../../src/repositories/question-set.repository');

const repository = require('../../src/repositories/question-set.repository');
const service = require('../../src/services/question-set.service');

describe('question-set.service', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('list returns paginated envelope scoped to host unless ADMIN', async () => {
    repository.findAndCount.mockResolvedValue({
      rows: [{ question_set_id: 1, title: 'Set A' }],
      count: 1,
    });

    const hostResult = await service.list({ page: 1, limit: 10 }, { user_id: 1, role: 'HOST' });
    expect(repository.findAndCount).toHaveBeenCalledWith(expect.objectContaining({ hostId: 1, limit: 10, offset: 0 }));
    expect(hostResult.meta).toEqual({ page: 1, limit: 10, total: 1, pages: 1 });

    await service.list({}, { user_id: 99, role: 'ADMIN' });
    expect(repository.findAndCount).toHaveBeenLastCalledWith(expect.objectContaining({ hostId: undefined }));
  });

  test('findOwnedOrFail enforces ownership and throws 404 or 403', async () => {
    repository.findById.mockResolvedValueOnce(null);
    await expect(service.findOwnedOrFail(999, { user_id: 1, role: 'HOST' })).rejects.toMatchObject({
      status: 404,
      code: 'QUESTION_SET_NOT_FOUND',
    });

    repository.findById.mockResolvedValueOnce({ question_set_id: 1, host_id: 1 });
    await expect(service.findOwnedOrFail(1, { user_id: 2, role: 'HOST' })).rejects.toMatchObject({
      status: 403,
      code: 'FORBIDDEN',
    });

    repository.findById.mockResolvedValueOnce({ question_set_id: 1, host_id: 1 });
    const asAdmin = await service.findOwnedOrFail(1, { user_id: 2, role: 'ADMIN' });
    expect(asAdmin.question_set_id).toBe(1);
  });
});
