const { Answer } = require('../models');

function findByPlayerAndRound(sessionPlayerId, roundNumber, transaction) {
  return Answer.findOne({
    where: { session_player_id: sessionPlayerId, round_number: roundNumber },
    transaction,
  });
}

function create(data, transaction) {
  return Answer.create(data, { transaction });
}

module.exports = { findByPlayerAndRound, create };
