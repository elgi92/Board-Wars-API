const { body } = require('express-validator');
const { codeParam } = require('./session.validator');

const answerRules = [
  codeParam,
  body('choice_id')
    .exists()
    .withMessage('choice_id is required')
    .bail()
    .isInt({ min: 1 })
    .withMessage('choice_id must be a positive whole number')
    .toInt(),
];

const moveRules = [
  codeParam,
  body('direction')
    .exists()
    .withMessage('direction is required')
    .bail()
    .isIn(['up', 'down', 'left', 'right'])
    .withMessage('direction must be up, down, left, or right'),
];

module.exports = { answerRules, moveRules };
