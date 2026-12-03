const { Question, Choice, sequelize } = require('../models');

const WITH_CHOICES = [{
  model: Choice,
  as: 'choices',
  separate: true,
  order: [['choice_index', 'ASC']],
}];

function findAndCountBySet(questionSetId, { type, sort = 'order_index', order = 'asc', limit = 10, offset = 0 }) {
  const where = { question_set_id: questionSetId };
  if (type) where.type = type;

  return Question.findAndCountAll({
    where,
    include: WITH_CHOICES,
    order: [[sort, order.toUpperCase()], ['question_id', 'ASC']],
    distinct: true,
    limit,
    offset,
  });
}

function findAllBySet(questionSetId, transaction) {
  return Question.findAll({
    where: { question_set_id: questionSetId },
    include: WITH_CHOICES,
    order: [['order_index', 'ASC'], ['question_id', 'ASC']],
    transaction,
  });
}

function findFirstBySet(questionSetId, transaction) {
  return Question.findOne({
    where: { question_set_id: questionSetId },
    order: [['order_index', 'ASC'], ['question_id', 'ASC']],
    transaction,
  });
}

function findById(questionId, transaction) {
  return Question.findByPk(questionId, {
    include: WITH_CHOICES,
    transaction,
  });
}

function findBySetAndId(questionSetId, questionId) {
  return Question.findOne({
    where: { question_set_id: questionSetId, question_id: questionId },
    include: WITH_CHOICES,
  });
}

async function findNextOrderIndex(questionSetId) {
  const maxOrder = await Question.max('order_index', { where: { question_set_id: questionSetId } });
  return (Number.isInteger(maxOrder) ? maxOrder : 0) + 1;
}

function createWithChoices(questionData, choiceTexts) {
  return sequelize.transaction(async (transaction) => {
    const question = await Question.create(questionData, { transaction });
    const rows = choiceTexts.map((choiceText, index) => ({
      question_id: question.question_id,
      choice_index: index,
      choice_text: choiceText,
    }));
    await Choice.bulkCreate(rows, { transaction });
    return findById(question.question_id, transaction);
  });
}

function updateWithChoices(question, changes, choiceTexts) {
  return sequelize.transaction(async (transaction) => {
    if (Object.keys(changes).length > 0) {
      await question.update(changes, { transaction });
    }
    if (choiceTexts) {
      await Choice.destroy({ where: { question_id: question.question_id }, transaction });
      const rows = choiceTexts.map((choiceText, index) => ({
        question_id: question.question_id,
        choice_index: index,
        choice_text: choiceText,
      }));
      await Choice.bulkCreate(rows, { transaction });
    }
    return findById(question.question_id, transaction);
  });
}

function remove(question) {
  return question.destroy();
}

module.exports = {
  findAndCountBySet,
  findAllBySet,
  findFirstBySet,
  findById,
  findBySetAndId,
  findNextOrderIndex,
  createWithChoices,
  updateWithChoices,
  remove,
};
