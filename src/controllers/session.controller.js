const { matchedData } = require('express-validator');
const service = require('../services/session.service');

async function create(req, res) {
  const { question_set_id: questionSetId } = matchedData(req);
  const session = await service.create(questionSetId, req.user);
  res.status(201).json(session);
}

async function get(req, res) {
  const { code } = matchedData(req);
  res.status(200).json(await service.findOrFail(code));
}

async function changeStatus(req, res) {
  const { code, status } = matchedData(req);
  res.status(200).json(await service.changeStatus(code, status, req.user));
}

async function nextRound(req, res) {
  const { code } = matchedData(req);
  res.status(200).json(await service.nextRound(code, req.user));
}

module.exports = { create, get, changeStatus, nextRound };
