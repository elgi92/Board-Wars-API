// ONE Sequelize instance (one connection pool) for the whole API.
// Every other file imports it from here - nobody opens a second one.
const { Sequelize, DataTypes } = require('sequelize');
const env = require('../config/env');
const dbConfig = require('../config/database')[env.nodeEnv];

const sequelize = new Sequelize(
  dbConfig.database,
  dbConfig.username,
  dbConfig.password,
  dbConfig
);

const User = require('./user')(sequelize, DataTypes);
const QuestionSet = require('./question-set')(sequelize, DataTypes);
const Question = require('./question')(sequelize, DataTypes);
const Choice = require('./choice')(sequelize, DataTypes);
const GameSession = require('./game-session')(sequelize, DataTypes);
const Seat = require('./seat')(sequelize, DataTypes);
const SessionPlayer = require('./session-player')(sequelize, DataTypes);
const Answer = require('./answer')(sequelize, DataTypes);

User.hasMany(QuestionSet, { foreignKey: 'host_id' });
QuestionSet.belongsTo(User, { foreignKey: 'host_id', as: 'host' });
QuestionSet.hasMany(Question, { foreignKey: 'question_set_id', as: 'questions' });
Question.belongsTo(QuestionSet, { foreignKey: 'question_set_id' });
Question.hasMany(Choice, { foreignKey: 'question_id', as: 'choices' });
Choice.belongsTo(Question, { foreignKey: 'question_id' });
User.hasMany(GameSession, { foreignKey: 'host_id' });
GameSession.belongsTo(User, { foreignKey: 'host_id', as: 'host' });
QuestionSet.hasMany(GameSession, { foreignKey: 'question_set_id' });
GameSession.belongsTo(QuestionSet, { foreignKey: 'question_set_id' });
GameSession.belongsTo(Question, { foreignKey: 'current_question_id', as: 'currentQuestion' });
GameSession.hasMany(Seat, { foreignKey: 'game', sourceKey: 'session_id' });
Seat.belongsTo(GameSession, { foreignKey: 'game', targetKey: 'session_id' });
User.hasMany(Seat, { foreignKey: 'user_id' });
Seat.belongsTo(User, { foreignKey: 'user_id' });
Seat.hasOne(SessionPlayer, { foreignKey: 'seat_id' });
SessionPlayer.belongsTo(Seat, { foreignKey: 'seat_id' });
GameSession.hasMany(SessionPlayer, { foreignKey: 'session_id' });
SessionPlayer.belongsTo(GameSession, { foreignKey: 'session_id' });
SessionPlayer.hasMany(Answer, { foreignKey: 'session_player_id', as: 'answers' });
Answer.belongsTo(SessionPlayer, { foreignKey: 'session_player_id' });
Question.hasMany(Answer, { foreignKey: 'question_id' });
Answer.belongsTo(Question, { foreignKey: 'question_id' });
Choice.hasMany(Answer, { foreignKey: 'choice_id' });
Answer.belongsTo(Choice, { foreignKey: 'choice_id' });

module.exports = {
  sequelize,
  Sequelize,
  DataTypes,
  User,
  QuestionSet,
  Question,
  Choice,
  GameSession,
  Seat,
  SessionPlayer,
  Answer,
};
