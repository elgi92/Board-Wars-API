module.exports = (sequelize, DataTypes) =>
  sequelize.define(
    'Seat',
    {
      seat_id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
      game: { type: DataTypes.INTEGER, allowNull: false },
      user_id: { type: DataTypes.INTEGER, allowNull: false },
      seat_number: { type: DataTypes.INTEGER },
      joined_at: { type: DataTypes.DATE, allowNull: false },
    },
    { tableName: 'seat', timestamps: false }
  );
