const { Router } = require('express');
const requireUser = require('../middlewares/require-user');
const validate = require('../middlewares/validate');
const uploadSetCover = require('../middlewares/upload-set-cover');
const rules = require('../validators/question-set.validator');
const controller = require('../controllers/question-set.controller');

const router = Router();

router.use(requireUser('HOST', 'ADMIN'));
router.get('/', rules.listRules, validate, controller.list);
router.get('/:id', rules.idParam, validate, controller.get);
router.post('/', rules.createRules, validate, controller.create);
router.patch('/:id', rules.updateRules, validate, controller.update);
router.post('/:id/cover', rules.idParam, validate, controller.authorizeCover, uploadSetCover, controller.uploadCover);
router.delete('/:id', rules.idParam, validate, controller.remove);
router.use('/:id/questions', require('./question.routes'));

module.exports = router;
