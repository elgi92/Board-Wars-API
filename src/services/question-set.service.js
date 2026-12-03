const fs = require('fs');
const path = require('path');
const repository = require('../repositories/question-set.repository');
const { toOffset, envelope } = require('../utils/paginate');
const { forbidden, notFound } = require('../errors/app-error');

const COVERS_DIR = path.join(__dirname, '..', '..', 'uploads', 'covers');

async function findOrFail(id) {
  const questionSet = await repository.findById(id);
  if (!questionSet) {
    throw notFound('QUESTION_SET_NOT_FOUND', `No question set has the id ${id}.`);
  }
  return questionSet;
}

function isOwner(questionSet, user) {
  return questionSet.host_id === user.user_id || user.role === 'ADMIN';
}

async function findOwnedOrFail(id, user) {
  const questionSet = await findOrFail(id);
  if (!isOwner(questionSet, user)) {
    throw forbidden('This question set belongs to another host.');
  }
  return questionSet;
}

function removeLocalCover(coverUrl) {
  if (!coverUrl || !coverUrl.startsWith('/uploads/covers/')) return;
  const filename = path.basename(coverUrl);
  const fullPath = path.join(COVERS_DIR, filename);
  if (fs.existsSync(fullPath)) fs.unlinkSync(fullPath);
}

async function list(query, user) {
  const page = query.page || 1;
  const limit = query.limit || 10;
  const { rows, count } = await repository.findAndCount({
    hostId: user.role === 'ADMIN' ? undefined : user.user_id,
    subject: query.subject,
    gradeLevel: query.grade_level,
    search: query.search,
    sort: query.sort,
    order: query.order,
    ...toOffset({ page, limit }),
  });
  return envelope(rows, count, { page, limit });
}

function get(id, user) {
  return findOwnedOrFail(id, user);
}

function create(data, user) {
  return repository.create({ ...data, host_id: user.user_id });
}

async function update(id, changes, user) {
  const questionSet = await findOwnedOrFail(id, user);
  return repository.update(questionSet, changes);
}

async function setCover(id, filename, user) {
  const questionSet = await findOwnedOrFail(id, user);
  const previousCover = questionSet.cover_url;
  const updated = await repository.update(questionSet, { cover_url: `/uploads/covers/${filename}` });
  removeLocalCover(previousCover);
  return updated;
}

async function remove(id, user) {
  const questionSet = await findOwnedOrFail(id, user);
  const previousCover = questionSet.cover_url;
  await repository.remove(questionSet);
  removeLocalCover(previousCover);
}

module.exports = { findOwnedOrFail, list, get, create, update, setCover, remove };
