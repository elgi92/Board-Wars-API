const { matchedData } = require('express-validator');
const userService = require('../services/user.service');

async function list(req, res) {
  const query = matchedData(req, { locations: ['query'] });
  const users = await userService.list({
    schoolId: query.school_id,
    role: query.role,
  });
  res.status(200).json({ users });
}

async function updateRole(req, res) {
  const { id } = matchedData(req, { locations: ['params'] });
  const { role } = matchedData(req, { locations: ['body'] });
  const user = await userService.updateRole(id, role, req.user);
  res.status(200).json({ user });
}

module.exports = { list, updateRole };
