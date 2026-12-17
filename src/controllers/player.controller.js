const { matchedData } = require('express-validator');
const sessionService = require('../services/session.service');
const service = require('../services/player.service');

async function join(req, res) {
  const { code, nickname } = matchedData(req);
  const { session, player, created } = await service.join(code, nickname, req.user);
  res.status(created ? 201 : 200).json({
    player_id: player.session_player_id,
    nickname: player.nickname,
    team_color: player.team_color,
    row_position: player.row_position,
    column_position: player.column_position,
    score: player.correct_answers,
    rejoined: !created,
    session: { code: session.join_code, status: session.status, current_round: session.current_round },
  });
}

async function list(req, res) {
  const { code, ...query } = matchedData(req);
  const session = await sessionService.findOrFail(code);
  res.status(200).json(await service.list(session.session_id, query));
}

module.exports = { join, list };
