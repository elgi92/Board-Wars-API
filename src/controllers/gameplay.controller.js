const { matchedData } = require('express-validator');
const service = require('../services/gameplay.service');

async function currentQuestion(req, res) {
  const { code } = matchedData(req, { locations: ['params'] });
  res.status(200).json(await service.getCurrentQuestion(code));
}

async function submitAnswer(req, res) {
  const { code } = matchedData(req, { locations: ['params'] });
  const { choice_id: choiceId } = matchedData(req, { locations: ['body'] });
  res.status(201).json(await service.submitAnswer(code, choiceId, req.user));
}

async function movePawn(req, res) {
  const { code } = matchedData(req, { locations: ['params'] });
  const { direction } = matchedData(req, { locations: ['body'] });
  res.status(200).json(await service.movePawn(code, direction, req.user));
}

module.exports = { currentQuestion, submitAnswer, movePawn };
