const { body, param } = require('express-validator');
const { pageRules, sortRules } = require('./list.validator');

const codeParam = param('code')
  .matches(/^[1-9][0-9]{5}$/)
  .withMessage('the join code must be six digits');

const createRules = [
  body('question_set_id')
    .isInt({ min: 1 })
    .withMessage('question_set_id must be a positive whole number')
    .toInt(),
];

const statusRules = [
  codeParam,
  body('status')
    .isIn(['active', 'finished'])
    .withMessage('status must be active or finished'),
];

const joinRules = [
  codeParam,
  body('nickname')
    .exists()
    .withMessage('nickname is required')
    .bail()
    .isString()
    .withMessage('nickname must be text')
    .bail()
    .trim()
    .isLength({ min: 2, max: 20 })
    .withMessage('nickname must be 2 to 20 characters long'),
];

const listPlayersRules = [
  codeParam,
  ...pageRules,
  ...sortRules(['session_player_id', 'nickname', 'correct_answers', 'wrong_answers', 'row_position', 'column_position']),
];

module.exports = { codeParam, createRules, statusRules, joinRules, listPlayersRules };
