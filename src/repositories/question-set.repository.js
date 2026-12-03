const { Op } = require('sequelize');
const { QuestionSet } = require('../models');

function findAndCount({ hostId, subject, gradeLevel, search, sort = 'question_set_id', order = 'asc', limit = 10, offset = 0 }) {
  const where = {};
  if (hostId !== undefined) where.host_id = hostId;
  if (subject) where.subject = subject;
  if (gradeLevel) where.grade_level = gradeLevel;
  if (search) {
    const escaped = search.replace(/[\\%_]/g, '\\$&');
    const pattern = `%${escaped}%`;
    where[Op.or] = [
      { title: { [Op.iLike]: pattern } },
      { description: { [Op.iLike]: pattern } },
    ];
  }

  return QuestionSet.findAndCountAll({
    where,
    order: [[sort, order.toUpperCase()]],
    limit,
    offset,
  });
}

function findById(id) {
  return QuestionSet.findByPk(id);
}

function create(data) {
  return QuestionSet.create(data);
}

function update(questionSet, changes) {
  return questionSet.update(changes);
}

function remove(questionSet) {
  return questionSet.destroy();
}

module.exports = { findAndCount, findById, create, update, remove };
