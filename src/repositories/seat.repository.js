const { Seat } = require('../models');

function findByGameUser(game, userId) {
  return Seat.findOne({ where: { game, user_id: userId } });
}

function countByGame(game) {
  return Seat.count({ where: { game } });
}

function findAllByGame(game) {
  return Seat.findAll({ where: { game }, order: [['seat_number', 'ASC']] });
}

function create(data) {
  return Seat.create(data);
}

module.exports = { findByGameUser, countByGame, findAllByGame, create };
