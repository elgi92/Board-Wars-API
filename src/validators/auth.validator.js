const { body } = require('express-validator');

const schoolId = () =>
  body('school_id')
    .exists()
    .withMessage('school_id is required')
    .bail()
    .isString()
    .withMessage('school_id must be text')
    .bail()
    .trim()
    .matches(/^[0-9]{4}-[0-9]{4}$/)
    .withMessage('school_id must use the format 2099-0001');

const fullName = () =>
  body('full_name')
    .exists()
    .withMessage('full_name is required')
    .bail()
    .isString()
    .withMessage('full_name must be text')
    .bail()
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('full_name must be 2 to 100 characters long');

const email = () =>
  body('email')
    .exists()
    .withMessage('email is required')
    .bail()
    .isEmail()
    .withMessage('email must be a valid email address')
    .normalizeEmail()
    .isLength({ max: 254 })
    .withMessage('email must be at most 254 characters long');

const password = () =>
  body('password')
    .exists()
    .withMessage('password is required')
    .bail()
    .isString()
    .withMessage('password must be text')
    .bail()
    .isLength({ min: 8, max: 72 })
    .withMessage('password must be 8 to 72 characters long');

const registerRules = [schoolId(), fullName(), email(), password()];
const loginRules = [schoolId(), password()];

module.exports = { registerRules, loginRules };
