const { matchedData } = require('express-validator');
const service = require('../services/question.service');

async function list(req, res) {
  const { id } = matchedData(req, { locations: ['params'] });
  const query = matchedData(req, { locations: ['query'] });
  res.status(200).json(await service.list(id, query, req.user));
}

async function get(req, res) {
  const { id, questionId } = matchedData(req, { locations: ['params'] });
  res.status(200).json(await service.get(id, questionId, req.user));
}

async function create(req, res) {
  const { id } = matchedData(req, { locations: ['params'] });
  const body = matchedData(req, { locations: ['body'] });
  res.status(201).json(await service.create(id, body, req.user));
}

async function update(req, res) {
  const { id, questionId } = matchedData(req, { locations: ['params'] });
  const changes = matchedData(req, { locations: ['body'] });
  res.status(200).json(await service.update(id, questionId, changes, req.user));
}

async function remove(req, res) {
  const { id, questionId } = matchedData(req, { locations: ['params'] });
  await service.remove(id, questionId, req.user);
  res.status(204).send();
}

module.exports = { list, get, create, update, remove };
