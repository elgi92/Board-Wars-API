const { Router } = require('express');
const requireUser = require('../middlewares/require-user');
const validate = require('../middlewares/validate');
const rules = require('../validators/user.validator');
const controller = require('../controllers/user.controller');

const router = Router();

router.use(requireUser('ADMIN'));
router.get('/', rules.listRules, validate, controller.list);
router.patch('/:id/role', rules.updateRoleRules, validate, controller.updateRole);

module.exports = router;
