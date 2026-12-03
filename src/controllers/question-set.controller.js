const { matchedData } = require('express-validator');
const service = require('../services/question-set.service');

async function list(req, res) {
  const query = matchedData(req, { locations: ['query'] });
  res.status(200).json(await service.list(query, req.user));
}

async function get(req, res) {
  const { id } = matchedData(req);
  res.status(200).json(await service.get(id, req.user));
}

async function create(req, res) {
  res.status(201).json(await service.create(matchedData(req, { locations: ['body'] }), req.user));
}

async function update(req, res) {
  const data = matchedData(req, { locations: ['body', 'params'] });
  const { id, ...changes } = data;
  res.status(200).json(await service.update(id, changes, req.user));
}

async function authorizeCover(req, res, next) {
  const { id } = matchedData(req, { locations: ['params'] });
  await service.findOwnedOrFail(id, req.user);
  next();
}

async function uploadCover(req, res) {
  const { id } = matchedData(req, { locations: ['params'] });
  res.status(200).json(await service.setCover(id, req.file.filename, req.user));
}

async function remove(req, res) {
  const { id } = matchedData(req);
  await service.remove(id, req.user);
  res.status(204).send();
}

module.exports = { list, get, create, update, authorizeCover, uploadCover, remove };
