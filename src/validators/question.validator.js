const { body, param, query } = require('express-validator');
const { pageRules, sortRules } = require('./list.validator');

const setIdParam = param('id')
  .isInt({ min: 1 })
  .withMessage('id must be a positive whole number')
  .toInt();

const questionIdParam = param('questionId')
  .isInt({ min: 1 })
  .withMessage('questionId must be a positive whole number')
  .toInt();

const listRules = [
  setIdParam,
  ...pageRules,
  ...sortRules(['question_id', 'order_index', 'type', 'time_limit_sec', 'created_at']),
  query('type').optional().isIn(['multiple_choice', 'true_false']).withMessage('type must be multiple_choice or true_false'),
];

const textRequired = body('text')
  .exists()
  .withMessage('text is required')
  .bail()
  .isString()
  .withMessage('text must be text')
  .bail()
  .trim()
  .isLength({ min: 1, max: 1000 })
  .withMessage('text must be 1 to 1000 characters long');

const typeRequired = body('type')
  .exists()
  .withMessage('type is required')
  .bail()
  .isIn(['multiple_choice', 'true_false'])
  .withMessage('type must be multiple_choice or true_false');

const choicesRequired = [
  body('choices')
    .exists()
    .withMessage('choices is required')
    .bail()
    .isArray({ min: 2, max: 6 })
    .withMessage('choices must have 2 to 6 items'),
  body('choices.*')
    .isString()
    .withMessage('each choice must be text')
    .bail()
    .trim()
    .isLength({ min: 1, max: 500 })
    .withMessage('each choice must be 1 to 500 characters long'),
];

const correctIndexRequired = body('correct_index')
  .exists()
  .withMessage('correct_index is required')
  .bail()
  .isInt({ min: 0 })
  .withMessage('correct_index must be a whole number from 0')
  .toInt();

const createRules = [
  setIdParam,
  textRequired,
  typeRequired,
  ...choicesRequired,
  correctIndexRequired,
  body('time_limit_sec').optional().isInt({ min: 5, max: 300 }).withMessage('time_limit_sec must be 5 to 300').toInt(),
  body('order_index').optional().isInt({ min: 0 }).withMessage('order_index must be a whole number from 0').toInt(),
];

const updateRules = [
  setIdParam,
  questionIdParam,
  body('text').optional().isString().withMessage('text must be text').bail().trim().isLength({ min: 1, max: 1000 }).withMessage('text must be 1 to 1000 characters long'),
  body('type').optional().isIn(['multiple_choice', 'true_false']).withMessage('type must be multiple_choice or true_false'),
  body('choices').optional().isArray({ min: 2, max: 6 }).withMessage('choices must have 2 to 6 items'),
  body('choices.*').isString().withMessage('each choice must be text').bail().trim().isLength({ min: 1, max: 500 }).withMessage('each choice must be 1 to 500 characters long'),
  body('correct_index').optional().isInt({ min: 0 }).withMessage('correct_index must be a whole number from 0').toInt(),
  body('time_limit_sec').optional().isInt({ min: 5, max: 300 }).withMessage('time_limit_sec must be 5 to 300').toInt(),
  body('order_index').optional().isInt({ min: 0 }).withMessage('order_index must be a whole number from 0').toInt(),
  body().custom((value) => {
    const editable = ['text', 'type', 'choices', 'correct_index', 'time_limit_sec', 'order_index'];
    if (!Object.keys(value || {}).some((key) => editable.includes(key))) {
      throw new Error('send at least one editable question field');
    }
    return true;
  }),
];

module.exports = { setIdParam, questionIdParam, listRules, createRules, updateRules };
