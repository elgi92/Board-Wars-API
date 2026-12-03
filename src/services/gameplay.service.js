const { sequelize } = require('../models');
const sessionService = require('./session.service');
const sessionRepository = require('../repositories/game-session.repository');
const questionRepository = require('../repositories/question.repository');
const playerRepository = require('../repositories/session-player.repository');
const answerRepository = require('../repositories/answer.repository');
const { badRequest, conflict, forbidden, notFound } = require('../errors/app-error');

const BOARD_MIN = 1;
const BOARD_MAX = 15;
const MOVES = {
  up: [-1, 0],
  down: [1, 0],
  left: [0, -1],
  right: [0, 1],
};

async function getCurrentQuestion(code) {
  const session = await sessionService.findOrFail(code);
  if (session.status !== 'active') {
    throw conflict('SESSION_NOT_ACTIVE', 'This game is not active.');
  }
  if (!session.current_question_id) {
    throw conflict('NO_ACTIVE_QUESTION', 'No question is active for this round.');
  }

  const question = await questionRepository.findById(session.current_question_id);
  if (!question) {
    throw conflict('NO_ACTIVE_QUESTION', 'No question is active for this round.');
  }

  return {
    session_code: session.join_code,
    status: session.status,
    current_round: session.current_round,
    question: {
      question_id: question.question_id,
      text: question.text,
      type: question.type,
      time_limit_sec: question.time_limit_sec,
      order_index: question.order_index,
      choices: question.choices.map((c) => ({
        choice_id: c.choice_id,
        choice_index: c.choice_index,
        choice_text: c.choice_text,
      })),
    },
  };
}

async function submitAnswer(code, choiceId, user) {
  return sequelize.transaction(async (transaction) => {
    const session = await sessionRepository.findByCode(code, {
      transaction,
      lock: transaction.LOCK.UPDATE,
    });
    if (!session) throw notFound('SESSION_NOT_FOUND', `No game session has the code ${code}.`);
    if (session.status !== 'active') {
      throw conflict('SESSION_NOT_ACTIVE', 'You can only answer during an active game.');
    }
    if (!session.current_question_id) {
      throw conflict('NO_ACTIVE_QUESTION', 'No question is active for this round.');
    }

    const player = await playerRepository.findBySessionAndUser(session.session_id, user.user_id, transaction);
    if (!player) {
      throw forbidden('You have not joined this game session.');
    }
    if (player.finished) {
      throw conflict('PLAYER_ALREADY_FINISHED', 'You have already reached the opposing edge.');
    }

    const existingAnswer = await answerRepository.findByPlayerAndRound(
      player.session_player_id,
      session.current_round,
      transaction
    );
    if (existingAnswer) {
      throw conflict('ALREADY_ANSWERED', 'You have already answered this round.');
    }

    const question = await questionRepository.findById(session.current_question_id, transaction);
    if (!question) {
      throw conflict('NO_ACTIVE_QUESTION', 'No question is active for this round.');
    }

    const choice = question.choices.find((c) => c.choice_id === choiceId);
    if (!choice) {
      throw badRequest('INVALID_CHOICE', 'That choice does not belong to the active question.');
    }

    const isCorrect = choice.choice_index === question.correct_index;
    const answer = await answerRepository.create({
      session_player_id: player.session_player_id,
      question_id: question.question_id,
      choice_id: choice.choice_id,
      round_number: session.current_round,
      is_correct: isCorrect,
      answered_at: new Date(),
    }, transaction);

    const updated = await playerRepository.update(player, {
      correct_answers: isCorrect ? player.correct_answers + 1 : player.correct_answers,
      wrong_answers: isCorrect ? player.wrong_answers : player.wrong_answers + 1,
      movement_available: isCorrect ? true : player.movement_available,
    }, transaction);

    return {
      answer_id: answer.answer_id,
      round_number: answer.round_number,
      is_correct: answer.is_correct,
      movement_available: updated.movement_available,
      correct_answers: updated.correct_answers,
      wrong_answers: updated.wrong_answers,
    };
  });
}

async function movePawn(code, direction, user) {
  return sequelize.transaction(async (transaction) => {
    const session = await sessionRepository.findByCode(code, {
      transaction,
      lock: transaction.LOCK.UPDATE,
    });
    if (!session) throw notFound('SESSION_NOT_FOUND', `No game session has the code ${code}.`);
    if (session.status !== 'active') {
      throw conflict('SESSION_NOT_ACTIVE', 'You can only move during an active game.');
    }

    const player = await playerRepository.findBySessionAndUser(session.session_id, user.user_id, transaction);
    if (!player) {
      throw forbidden('You have not joined this game session.');
    }
    if (player.finished) {
      throw conflict('PLAYER_ALREADY_FINISHED', 'You have already reached the opposing edge.');
    }
    if (!player.movement_available) {
      throw conflict('NO_MOVEMENT_AVAILABLE', 'Answer a question correctly before moving.');
    }

    const [dRow, dCol] = MOVES[direction];
    const nextRow = player.row_position + dRow;
    const nextCol = player.column_position + dCol;
    if (nextRow < BOARD_MIN || nextRow > BOARD_MAX || nextCol < BOARD_MIN || nextCol > BOARD_MAX) {
      throw badRequest('OUT_OF_BOUNDS', 'Cannot move outside the 15x15 board.');
    }

    const occupant = await playerRepository.findByPosition(session.session_id, nextRow, nextCol, transaction);
    if (occupant) {
      throw conflict('SQUARE_OCCUPIED', 'That square is already occupied by another pawn.');
    }

    const reachedGoal = (player.team_color === 'RED' && nextRow === BOARD_MIN)
      || (player.team_color === 'BLUE' && nextRow === BOARD_MAX);
    const finishedAt = reachedGoal ? new Date() : null;

    const updatedPlayer = await playerRepository.update(player, {
      row_position: nextRow,
      column_position: nextCol,
      movement_available: false,
      finished: reachedGoal,
      finished_at: finishedAt,
    }, transaction);

    let winnerTeam = session.winner_team;
    if (reachedGoal && !winnerTeam) {
      const remaining = await playerRepository.countUnfinishedByTeam(
        session.session_id,
        player.team_color,
        transaction
      );
      if (remaining === 0) {
        await sessionRepository.update(session, { winner_team: player.team_color }, transaction);
        winnerTeam = player.team_color;
      }
    }

    return {
      session_player_id: updatedPlayer.session_player_id,
      nickname: updatedPlayer.nickname,
      team_color: updatedPlayer.team_color,
      row_position: updatedPlayer.row_position,
      column_position: updatedPlayer.column_position,
      movement_available: updatedPlayer.movement_available,
      finished: updatedPlayer.finished,
      finished_at: updatedPlayer.finished_at,
      winner_team: winnerTeam,
    };
  });
}

module.exports = { getCurrentQuestion, submitAnswer, movePawn };
