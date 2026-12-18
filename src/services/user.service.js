const userRepository = require('../repositories/user.repository');
const { publicUser } = require('./auth.service');
const { conflict, notFound } = require('../errors/app-error');

async function list({ schoolId, role } = {}) {
  if (schoolId) {
    const user = await userRepository.findBySchoolId(schoolId);
    if (!user || (role && user.role !== role)) return [];
    return [publicUser(user)];
  }
  const users = await userRepository.findAll({ role });
  return users.map(publicUser);
}

async function updateRole(userId, role, actor) {
  const user = await userRepository.findById(userId);
  if (!user) {
    throw notFound('USER_NOT_FOUND', `No user has the id ${userId}.`);
  }
  if (user.user_id === actor.user_id && role !== 'ADMIN') {
    throw conflict('CANNOT_DEMOTE_SELF', 'You cannot remove your own ADMIN role.');
  }
  const updated = await userRepository.update(user, { role });
  return publicUser(updated);
}

module.exports = { list, updateRole };
