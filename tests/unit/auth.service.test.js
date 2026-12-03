jest.mock('../../src/repositories/user.repository');
jest.mock('../../src/security/password');
jest.mock('../../src/security/token');

const userRepository = require('../../src/repositories/user.repository');
const password = require('../../src/security/password');
const token = require('../../src/security/token');
const authService = require('../../src/services/auth.service');

describe('auth.service', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('register hashes password, forces PLAYER role, and omits password_hash', async () => {
    password.hash.mockResolvedValue('$2b$10$hashed');
    userRepository.create.mockResolvedValue({
      user_id: 10,
      school_id: '2099-1001',
      full_name: 'Test Player',
      email: 'test@boardwars.test',
      role: 'PLAYER',
      password_hash: '$2b$10$hashed',
      created_at: new Date('2026-10-15T00:00:00.000Z'),
    });

    const user = await authService.register({
      school_id: '2099-1001',
      full_name: 'Test Player',
      email: 'test@boardwars.test',
      password: 'Password123',
      role: 'ADMIN',
    });

    expect(userRepository.create).toHaveBeenCalledWith(expect.objectContaining({ role: 'PLAYER' }));
    expect(user.password_hash).toBeUndefined();
    expect(user.role).toBe('PLAYER');
  });

  test('login returns identical 401 INVALID_CREDENTIALS for missing user and bad password', async () => {
    userRepository.findForLogin.mockResolvedValueOnce(null);
    password.matches.mockResolvedValueOnce(false);
    await expect(authService.login('2099-9999', 'wrong')).rejects.toMatchObject({
      status: 401,
      code: 'INVALID_CREDENTIALS',
      message: 'School ID or password is incorrect.',
    });

    userRepository.findForLogin.mockResolvedValueOnce({ user_id: 1, password_hash: '$2b$10$abc' });
    password.matches.mockResolvedValueOnce(false);
    await expect(authService.login('2099-0001', 'wrong')).rejects.toMatchObject({
      status: 401,
      code: 'INVALID_CREDENTIALS',
      message: 'School ID or password is incorrect.',
    });
  });

  test('login issues token and public user when credentials match', async () => {
    userRepository.findForLogin.mockResolvedValue({
      user_id: 1,
      school_id: '2099-0001',
      full_name: 'Host',
      email: 'host@boardwars.test',
      role: 'HOST',
      password_hash: '$2b$10$abc',
      created_at: new Date('2026-10-15T00:00:00.000Z'),
    });
    password.matches.mockResolvedValue(true);
    token.issue.mockReturnValue('signed.jwt.token');

    const result = await authService.login('2099-0001', 'Postman-Pass-2026');
    expect(result.token).toBe('signed.jwt.token');
    expect(result.user.password_hash).toBeUndefined();
  });
});
