const { matchedData } = require('express-validator');
const authService = require('../services/auth.service');

async function register(req, res) {
  const user = await authService.register(matchedData(req, { locations: ['body'] }));
  res.status(201).json({ user });
}

async function login(req, res) {
  const { school_id: schoolId, password } = matchedData(req, { locations: ['body'] });
  res.status(200).json(await authService.login(schoolId, password));
}

function me(req, res) {
  res.status(200).json({ user: authService.publicUser(req.account) });
}

module.exports = { register, login, me };
