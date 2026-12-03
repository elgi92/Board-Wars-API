const { Router } = require('express');
const requireUser = require('../middlewares/require-user');
const validate = require('../middlewares/validate');
const rules = require('../validators/session.validator');
const gameplayRules = require('../validators/gameplay.validator');
const sessionController = require('../controllers/session.controller');
const playerController = require('../controllers/player.controller');
const gameplayController = require('../controllers/gameplay.controller');

const router = Router();

router.post('/', requireUser('HOST', 'ADMIN'), rules.createRules, validate, sessionController.create);
router.get('/:code', rules.codeParam, validate, sessionController.get);
router.patch('/:code', requireUser('HOST', 'ADMIN'), rules.statusRules, validate, sessionController.changeStatus);
router.post('/:code/next-round', requireUser('HOST', 'ADMIN'), rules.codeParam, validate, sessionController.nextRound);
router.get('/:code/current-question', requireUser(), rules.codeParam, validate, gameplayController.currentQuestion);
router.post('/:code/answers', requireUser(), gameplayRules.answerRules, validate, gameplayController.submitAnswer);
router.post('/:code/moves', requireUser(), gameplayRules.moveRules, validate, gameplayController.movePawn);
router.post('/:code/players', requireUser(), rules.joinRules, validate, playerController.join);
router.get('/:code/players', rules.listPlayersRules, validate, playerController.list);

module.exports = router;
