const password = require('../security/password');
const token = require('../security/token');
const userRepository = require('../repositories/user.repository');
const { unauthorized } = require('../errors/app-error');

function publicUser(user) {
  return {
    user_id: user.user_id,
    school_id: user.school_id,
    full_name: user.full_name,
    email: user.email,
    role: user.role,
    created_at: user.created_at,
  };
}

async function register(data) {
  const passwordHash = await password.hash(data.password);
  const user = await userRepository.create({
    school_id: data.school_id,
    full_name: data.full_name,
    email: data.email,
    role: 'PLAYER',
    password_hash: passwordHash,
  });
  return publicUser(user);
}

async function login(schoolId, plainPassword) {
  const user = await userRepository.findForLogin(schoolId);
  const valid = await password.matches(plainPassword, user && user.password_hash);
  if (!valid) {
    throw unauthorized('School ID or password is incorrect.', 'INVALID_CREDENTIALS');
  }
  return { token: token.issue(user), user: publicUser(user) };
}

module.exports = { register, login, publicUser };
