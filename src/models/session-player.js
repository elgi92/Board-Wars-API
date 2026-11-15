module.exports = (sequelize, DataTypes) =>
  sequelize.define(
    'SessionPlayer',
    {
      session_player_id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
      seat_id: { type: DataTypes.INTEGER, allowNull: false },
      session_id: { type: DataTypes.INTEGER, allowNull: false },
      nickname: { type: DataTypes.STRING(20), allowNull: false },
      team_color: { type: DataTypes.STRING(4), allowNull: false },
      row_position: { type: DataTypes.INTEGER, allowNull: false },
      column_position: { type: DataTypes.INTEGER, allowNull: false },
      correct_answers: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
      wrong_answers: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
      movement_available: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
      finished: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
      finished_at: { type: DataTypes.DATE },
    },
    { tableName: 'session_players', timestamps: false }
  );
