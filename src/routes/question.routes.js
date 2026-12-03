const { Router } = require('express');
const validate = require('../middlewares/validate');
const rules = require('../validators/question.validator');
const controller = require('../controllers/question.controller');

const router = Router({ mergeParams: true });

router.get('/', rules.listRules, validate, controller.list);
router.get('/:questionId', rules.setIdParam, rules.questionIdParam, validate, controller.get);
router.post('/', rules.createRules, validate, controller.create);
router.patch('/:questionId', rules.updateRules, validate, controller.update);
router.delete('/:questionId', rules.setIdParam, rules.questionIdParam, validate, controller.remove);

module.exports = router;
