const { GameSession } = require('../models');

function findByCode(joinCode, options = {}) {
  return GameSession.findOne({ where: { join_code: joinCode }, ...options });
}

function create(data) {
  return GameSession.create(data);
}

function update(session, changes, transaction) {
  return session.update(changes, { transaction });
}

module.exports = { findByCode, create, update };
