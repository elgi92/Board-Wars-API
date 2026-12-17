const { SessionPlayer, Seat } = require('../models');

const PLAYER_FIELDS = [
  'session_player_id',
  'nickname',
  'team_color',
  'row_position',
  'column_position',
  'correct_answers',
  'wrong_answers',
  'movement_available',
  'finished',
  'finished_at',
];

function findBySeat(seatId, transaction) {
  return SessionPlayer.findOne({ where: { seat_id: seatId }, transaction });
}

function findBySessionAndUser(sessionId, userId, transaction) {
  return SessionPlayer.findOne({
    where: { session_id: sessionId },
    include: [{ model: Seat, where: { user_id: userId }, attributes: [] }],
    transaction,
  });
}

function findAndCountBySession(sessionId, { sort = 'session_player_id', order = 'asc', limit = 10, offset = 0 }) {
  return SessionPlayer.findAndCountAll({
    where: { session_id: sessionId },
    attributes: PLAYER_FIELDS,
    order: [[sort, order.toUpperCase()], ['session_player_id', 'ASC']],
    limit,
    offset,
  });
}

function findByPosition(sessionId, rowPosition, columnPosition, transaction) {
  return SessionPlayer.findOne({
    where: { session_id: sessionId, row_position: rowPosition, column_position: columnPosition },
    transaction,
  });
}

function countUnfinishedByTeam(sessionId, teamColor, transaction) {
  return SessionPlayer.count({
    where: { session_id: sessionId, team_color: teamColor, finished: false },
    transaction,
  });
}

function countBySessionAndTeam(sessionId, teamColor, transaction) {
  return SessionPlayer.count({
    where: { session_id: sessionId, team_color: teamColor },
    transaction,
  });
}

function create(data, transaction) {
  return SessionPlayer.create(data, { transaction });
}

function update(player, changes, transaction) {
  return player.update(changes, { transaction });
}

module.exports = {
  findBySeat,
  findBySessionAndUser,
  findAndCountBySession,
  findByPosition,
  countUnfinishedByTeam,
  countBySessionAndTeam,
  create,
  update,
};
