const { sequelize } = require('../models');
const sessionRepository = require('../repositories/game-session.repository');
const seatRepository = require('../repositories/seat.repository');
const playerRepository = require('../repositories/session-player.repository');
const { toOffset, envelope } = require('../utils/paginate');
const { conflict, notFound } = require('../errors/app-error');

const MAX_PLAYERS = 30;
const MAX_PER_TEAM = 15;

function chooseBalancedTeam(redCount, blueCount) {
  if (redCount >= MAX_PER_TEAM) return 'BLUE';
  if (blueCount >= MAX_PER_TEAM) return 'RED';
  if (redCount < blueCount) return 'RED';
  if (blueCount < redCount) return 'BLUE';
  return Math.random() < 0.5 ? 'RED' : 'BLUE';
}

async function join(code, nickname, user) {
  return sequelize.transaction(async (transaction) => {
    const session = await sessionRepository.findByCode(code, {
      transaction,
      lock: transaction.LOCK.UPDATE,
    });
    if (!session) throw notFound('SESSION_NOT_FOUND', `No game session has the code ${code}.`);

    const existingSeat = await seatRepository.findByGameUser(session.session_id, user.user_id, transaction);
    if (existingSeat) {
      const player = await playerRepository.findBySeat(existingSeat.seat_id, transaction);
      return { session, player, created: false };
    }

    if (session.status === 'finished') {
      throw conflict('SESSION_ENDED', 'This game has ended.');
    }
    if (session.status !== 'waiting') {
      throw conflict('SESSION_NOT_JOINABLE', 'This game has already started.');
    }

    const currentCount = await seatRepository.countByGame(session.session_id, transaction);
    if (currentCount >= MAX_PLAYERS) {
      throw conflict('SESSION_FULL', 'This game is full.');
    }

    const seatNumber = currentCount + 1;
    const seat = await seatRepository.create({
      game: session.session_id,
      user_id: user.user_id,
      seat_number: seatNumber,
      joined_at: new Date(),
    }, transaction);

    const redCount = await playerRepository.countBySessionAndTeam(session.session_id, 'RED', transaction);
    const blueCount = await playerRepository.countBySessionAndTeam(session.session_id, 'BLUE', transaction);
    const teamColor = chooseBalancedTeam(redCount, blueCount);
    const teamIndex = (teamColor === 'RED' ? redCount : blueCount) + 1;

    const player = await playerRepository.create({
      seat_id: seat.seat_id,
      session_id: session.session_id,
      nickname,
      team_color: teamColor,
      row_position: teamColor === 'RED' ? 15 : 1,
      column_position: teamIndex,
    }, transaction);

    return { session, player, created: true };
  });
}

async function list(sessionId, query = {}) {
  const page = query.page || 1;
  const limit = query.limit || 10;
  const { rows, count } = await playerRepository.findAndCountBySession(sessionId, {
    sort: query.sort,
    order: query.order,
    ...toOffset({ page, limit }),
  });
  return envelope(rows, count, { page, limit });
}

module.exports = { join, list, chooseBalancedTeam };
