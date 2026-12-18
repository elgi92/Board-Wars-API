const { body, param, query } = require('express-validator');

const ROLES = ['PLAYER', 'HOST', 'ADMIN'];

const listRules = [
  query('school_id')
    .optional()
    .isString()
    .withMessage('school_id must be text')
    .bail()
    .trim()
    .matches(/^[0-9]{4}-[0-9]{4}$/)
    .withMessage('school_id must use the format 2099-0001'),
  query('role')
    .optional()
    .isIn(ROLES)
    .withMessage(`role must be one of: ${ROLES.join(', ')}`),
];

const updateRoleRules = [
  param('id')
    .isInt({ min: 1 })
    .withMessage('id must be a positive whole number')
    .toInt(),
  body('role')
    .exists()
    .withMessage('role is required')
    .bail()
    .isIn(ROLES)
    .withMessage(`role must be one of: ${ROLES.join(', ')}`),
];

module.exports = { listRules, updateRoleRules, ROLES };
