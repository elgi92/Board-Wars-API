const { sequelize } = require('../models');
const questionSetRepository = require('../repositories/question-set.repository');
const questionRepository = require('../repositories/question.repository');
const sessionRepository = require('../repositories/game-session.repository');
const { constraintOf } = require('../errors/db-errors');
const { conflict, forbidden, notFound } = require('../errors/app-error');

const NEXT_STATUS = {
  waiting: ['active', 'finished'],
  active: ['finished'],
  finished: [],
};

function randomCode() {
  return String(Math.floor(100000 + Math.random() * 900000));
}

async function findOrFail(code) {
  const session = await sessionRepository.findByCode(code);
  if (!session) throw notFound('SESSION_NOT_FOUND', `No game session has the code ${code}.`);
  return session;
}

async function create(questionSetId, user) {
  const questionSet = await questionSetRepository.findById(questionSetId);
  if (!questionSet) {
    throw notFound('QUESTION_SET_NOT_FOUND', `No question set has the id ${questionSetId}.`);
  }
  if (questionSet.host_id !== user.user_id && user.role !== 'ADMIN') {
    throw forbidden('This question set belongs to another host.');
  }

  for (let attempt = 1; attempt <= 5; attempt += 1) {
    try {
      return await sessionRepository.create({
        host_id: user.user_id,
        question_set_id: questionSetId,
        join_code: randomCode(),
        status: 'waiting',
        current_round: 1,
      });
    } catch (error) {
      if (constraintOf(error) !== 'uq_game_sessions_join_code') throw error;
    }
  }
  throw new Error('Could not find a free join code after 5 attempts.');
}

async function changeStatus(code, status, user) {
  const session = await findOrFail(code);
  if (session.host_id !== user.user_id && user.role !== 'ADMIN') {
    throw forbidden('This game belongs to another host.');
  }
  if (!NEXT_STATUS[session.status].includes(status)) {
    throw conflict('INVALID_STATUS_CHANGE', `A ${session.status} game cannot become ${status}.`);
  }
  const changes = { status };
  if (status === 'active') {
    changes.started_at = new Date();
    const firstQuestion = await questionRepository.findFirstBySet(session.question_set_id);
    if (firstQuestion) changes.current_question_id = firstQuestion.question_id;
  }
  if (status === 'finished') changes.ended_at = new Date();
  return sessionRepository.update(session, changes);
}

async function nextRound(code, user) {
  return sequelize.transaction(async (transaction) => {
    const session = await sessionRepository.findByCode(code, {
      transaction,
      lock: transaction.LOCK.UPDATE,
    });
    if (!session) throw notFound('SESSION_NOT_FOUND', `No game session has the code ${code}.`);
    if (session.host_id !== user.user_id && user.role !== 'ADMIN') {
      throw forbidden('This game belongs to another host.');
    }
    if (session.status !== 'active') {
      throw conflict('SESSION_NOT_ACTIVE', 'Only an active game can advance rounds.');
    }

    const questions = await questionRepository.findAllBySet(session.question_set_id, transaction);
    if (questions.length === 0) {
      throw conflict('NO_QUESTIONS', 'This question set has no questions.');
    }

    let nextQuestion;
    if (!session.current_question_id) {
      [nextQuestion] = questions;
    } else {
      const currentIndex = questions.findIndex((q) => q.question_id === session.current_question_id);
      nextQuestion = currentIndex === -1 ? questions[0] : questions[currentIndex + 1];
    }

    if (!nextQuestion) {
      throw conflict('NO_MORE_QUESTIONS', 'All questions in this question set have already been played.');
    }

    return sessionRepository.update(
      session,
      {
        current_round: session.current_round + 1,
        current_question_id: nextQuestion.question_id,
      },
      transaction
    );
  });
}

module.exports = { findOrFail, create, changeStatus, nextRound };
