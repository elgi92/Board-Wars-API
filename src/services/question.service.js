const questionSetService = require('./question-set.service');
const questionRepository = require('../repositories/question.repository');
const { toOffset, envelope } = require('../utils/paginate');
const { badRequest, notFound } = require('../errors/app-error');

function validateChoiceRules(type, choiceCount, correctIndex) {
  if (type === 'true_false' && choiceCount !== 2) {
    throw badRequest('INVALID_CHOICES', 'true_false questions must have exactly 2 choices.');
  }
  if (correctIndex < 0 || correctIndex >= choiceCount) {
    throw badRequest('INVALID_CORRECT_INDEX', 'correct_index must match one of the choices.');
  }
}

async function findOwnedQuestion(questionSetId, questionId, user) {
  await questionSetService.findOwnedOrFail(questionSetId, user);
  const question = await questionRepository.findBySetAndId(questionSetId, questionId);
  if (!question) {
    throw notFound('QUESTION_NOT_FOUND', `No question ${questionId} exists in question set ${questionSetId}.`);
  }
  return question;
}

async function list(questionSetId, query, user) {
  await questionSetService.findOwnedOrFail(questionSetId, user);
  const page = query.page || 1;
  const limit = query.limit || 10;
  const { rows, count } = await questionRepository.findAndCountBySet(questionSetId, {
    type: query.type,
    sort: query.sort,
    order: query.order,
    ...toOffset({ page, limit }),
  });
  return envelope(rows, count, { page, limit });
}

function get(questionSetId, questionId, user) {
  return findOwnedQuestion(questionSetId, questionId, user);
}

async function create(questionSetId, data, user) {
  await questionSetService.findOwnedOrFail(questionSetId, user);
  validateChoiceRules(data.type, data.choices.length, data.correct_index);

  const orderIndex = data.order_index !== undefined
    ? data.order_index
    : await questionRepository.findNextOrderIndex(questionSetId);

  return questionRepository.createWithChoices(
    {
      question_set_id: questionSetId,
      text: data.text,
      type: data.type,
      correct_index: data.correct_index,
      time_limit_sec: data.time_limit_sec || 30,
      order_index: orderIndex,
    },
    data.choices
  );
}

async function update(questionSetId, questionId, data, user) {
  const question = await findOwnedQuestion(questionSetId, questionId, user);
  const nextType = data.type !== undefined ? data.type : question.type;
  const nextChoicesCount = data.choices !== undefined ? data.choices.length : question.choices.length;
  const nextCorrectIndex = data.correct_index !== undefined ? data.correct_index : question.correct_index;
  validateChoiceRules(nextType, nextChoicesCount, nextCorrectIndex);

  const { choices, ...changes } = data;
  return questionRepository.updateWithChoices(question, changes, choices);
}

async function remove(questionSetId, questionId, user) {
  const question = await findOwnedQuestion(questionSetId, questionId, user);
  await questionRepository.remove(question);
}

module.exports = { list, get, create, update, remove };
