const { body, param, query } = require('express-validator');
const { pageRules, sortRules } = require('./list.validator');

const idParam = param('id')
  .isInt({ min: 1 })
  .withMessage('id must be a positive whole number')
  .toInt();

const listRules = [
  ...pageRules,
  ...sortRules(['question_set_id', 'title', 'subject', 'grade_level', 'created_at']),
  query('subject').optional().isString().withMessage('subject must be text').bail().trim().isLength({ min: 1, max: 80 }),
  query('grade_level').optional().isString().withMessage('grade_level must be text').bail().trim().isLength({ min: 1, max: 40 }),
  query('search').optional().isString().withMessage('search must be text').bail().trim().isLength({ min: 1, max: 80 }),
];

const title = () =>
  body('title')
    .exists()
    .withMessage('title is required')
    .bail()
    .isString()
    .withMessage('title must be text')
    .bail()
    .trim()
    .isLength({ min: 3, max: 80 })
    .withMessage('title must be 3 to 80 characters long');

const description = () =>
  body('description')
    .exists()
    .withMessage('description is required')
    .bail()
    .isString()
    .withMessage('description must be text')
    .bail()
    .trim()
    .isLength({ min: 1 })
    .withMessage('description must not be empty');

const subject = () =>
  body('subject')
    .exists()
    .withMessage('subject is required')
    .bail()
    .isString()
    .withMessage('subject must be text')
    .bail()
    .trim()
    .isLength({ min: 1, max: 80 })
    .withMessage('subject must be 1 to 80 characters long');

const gradeLevel = () =>
  body('grade_level')
    .exists()
    .withMessage('grade_level is required')
    .bail()
    .isString()
    .withMessage('grade_level must be text')
    .bail()
    .trim()
    .isLength({ min: 1, max: 40 })
    .withMessage('grade_level must be 1 to 40 characters long');

const createRules = [title(), description(), subject(), gradeLevel()];
const updateRules = [
  idParam,
  body('title').optional().isString().withMessage('title must be text').bail().trim().isLength({ min: 3, max: 80 }).withMessage('title must be 3 to 80 characters long'),
  body('description').optional().isString().withMessage('description must be text').bail().trim().isLength({ min: 1 }).withMessage('description must not be empty'),
  body('subject').optional().isString().withMessage('subject must be text').bail().trim().isLength({ min: 1, max: 80 }).withMessage('subject must be 1 to 80 characters long'),
  body('grade_level').optional().isString().withMessage('grade_level must be text').bail().trim().isLength({ min: 1, max: 40 }).withMessage('grade_level must be 1 to 40 characters long'),
  body().custom((value) => {
    if (!Object.keys(value || {}).some((key) => ['title', 'description', 'subject', 'grade_level'].includes(key))) {
      throw new Error('send at least one editable question-set field');
    }
    return true;
  }),
];

module.exports = { idParam, listRules, createRules, updateRules };
