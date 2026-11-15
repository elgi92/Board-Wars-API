const questionSetRepository = require('../repositories/question-set.repository');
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
  if (status === 'active') changes.started_at = new Date();
  if (status === 'finished') changes.ended_at = new Date();
  return sessionRepository.update(session, changes);
}

module.exports = { findOrFail, create, changeStatus };
