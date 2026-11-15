const sessionService = require('./session.service');
const seatRepository = require('../repositories/seat.repository');
const playerRepository = require('../repositories/session-player.repository');
const { constraintOf } = require('../errors/db-errors');
const { conflict } = require('../errors/app-error');

const MAX_PLAYERS = 30;

async function join(code, nickname, user) {
  const session = await sessionService.findOrFail(code);
  let seat = await seatRepository.findByGameUser(session.session_id, user.user_id);

  if (seat) {
    const player = await playerRepository.findBySeat(seat.seat_id);
    return { session, player, created: false };
  }

  if (session.status === 'finished') {
    throw conflict('SESSION_ENDED', 'This game has ended.');
  }
  if (session.status !== 'waiting') {
    throw conflict('SESSION_NOT_JOINABLE', 'This game has already started.');
  }
  if (await seatRepository.countByGame(session.session_id) >= MAX_PLAYERS) {
    throw conflict('SESSION_FULL', 'This game is full.');
  }

  try {
    seat = await seatRepository.create({
      game: session.session_id,
      user_id: user.user_id,
      seat_number: (await seatRepository.countByGame(session.session_id)) + 1,
      joined_at: new Date(),
    });
  } catch (error) {
    if (constraintOf(error) !== 'uq_seat_game_user') throw error;
    seat = await seatRepository.findByGameUser(session.session_id, user.user_id);
    return { session, player: await playerRepository.findBySeat(seat.seat_id), created: false };
  }

  const seatIndex = seat.seat_number;
  try {
    const player = await playerRepository.create({
      seat_id: seat.seat_id,
      session_id: session.session_id,
      nickname,
      team_color: seatIndex <= 15 ? 'RED' : 'BLUE',
      row_position: seatIndex <= 15 ? 15 : 1,
      column_position: seatIndex <= 15 ? seatIndex : seatIndex - 15,
    });
    return { session, player, created: true };
  } catch (error) {
    throw error;
  }
}

function list(sessionId) {
  return playerRepository.findAllBySession(sessionId);
}

module.exports = { join, list };
