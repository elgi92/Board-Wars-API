const { Seat } = require('../models');

function findByGameUser(game, userId, transaction) {
  return Seat.findOne({ where: { game, user_id: userId }, transaction });
}

function countByGame(game, transaction) {
  return Seat.count({ where: { game }, transaction });
}

function findAllByGame(game) {
  return Seat.findAll({ where: { game }, order: [['seat_number', 'ASC']] });
}

function create(data, transaction) {
  return Seat.create(data, { transaction });
}

module.exports = { findByGameUser, countByGame, findAllByGame, create };
