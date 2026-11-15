const { SessionPlayer } = require('../models');

function findBySeat(seatId) {
  return SessionPlayer.findOne({ where: { seat_id: seatId } });
}

function findAllBySession(sessionId) {
  return SessionPlayer.findAll({
    where: { session_id: sessionId },
    attributes: ['session_player_id', 'nickname', 'team_color', 'row_position', 'column_position', 'correct_answers', 'wrong_answers', 'finished'],
    order: [['session_player_id', 'ASC']],
  });
}

function create(data) {
  return SessionPlayer.create(data);
}

module.exports = { findBySeat, findAllBySession, create };
