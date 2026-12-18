jest.mock('../../src/repositories/user.repository');

const userRepository = require('../../src/repositories/user.repository');
const userService = require('../../src/services/user.service');

describe('user.service', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('list returns public users and supports school_id and role filters', async () => {
    userRepository.findAll.mockResolvedValue([
      {
        user_id: 1,
        school_id: '2099-0001',
        full_name: 'Host',
        email: 'host@boardwars.test',
        role: 'HOST',
        password_hash: '$2b$10$secret',
        created_at: new Date('2026-10-15T00:00:00.000Z'),
      },
    ]);

    const all = await userService.list({});
    expect(userRepository.findAll).toHaveBeenCalledWith({ role: undefined });
    expect(all).toHaveLength(1);
    expect(all[0].password_hash).toBeUndefined();

    userRepository.findBySchoolId.mockResolvedValueOnce({
      user_id: 2,
      school_id: '2099-0002',
      full_name: 'Player',
      email: 'player@boardwars.test',
      role: 'PLAYER',
      created_at: new Date('2026-10-15T00:00:00.000Z'),
    });
    const bySchool = await userService.list({ schoolId: '2099-0002' });
    expect(bySchool).toHaveLength(1);
    expect(bySchool[0].role).toBe('PLAYER');

    userRepository.findBySchoolId.mockResolvedValueOnce({
      user_id: 2,
      school_id: '2099-0002',
      role: 'PLAYER',
    });
    const mismatchedRole = await userService.list({ schoolId: '2099-0002', role: 'HOST' });
    expect(mismatchedRole).toEqual([]);
  });

  test('updateRole promotes target user and prevents missing user or self-demotion', async () => {
    userRepository.findById.mockResolvedValueOnce(null);
    await expect(userService.updateRole(999, 'HOST', { user_id: 1 })).rejects.toMatchObject({
      status: 404,
      code: 'USER_NOT_FOUND',
    });

    userRepository.findById.mockResolvedValueOnce({ user_id: 1, role: 'ADMIN' });
    await expect(userService.updateRole(1, 'PLAYER', { user_id: 1 })).rejects.toMatchObject({
      status: 409,
      code: 'CANNOT_DEMOTE_SELF',
    });

    const target = { user_id: 5, school_id: '2099-0005', full_name: 'Promoted', email: 'p5@boardwars.test', role: 'PLAYER' };
    userRepository.findById.mockResolvedValueOnce(target);
    userRepository.update.mockResolvedValueOnce({ ...target, role: 'HOST' });

    const updated = await userService.updateRole(5, 'HOST', { user_id: 1 });
    expect(userRepository.update).toHaveBeenCalledWith(target, { role: 'HOST' });
    expect(updated.role).toBe('HOST');
  });
});
