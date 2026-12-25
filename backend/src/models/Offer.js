/*
 * An offer that changes the price of a booking. `kind` says how: ticketPercent and barPercent take `value` percent off,
 * ticketPrice makes every ticket cost at most `value` grosze. Every condition that is filled in has to be met.
 */
const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

module.exports = sequelize.define('Offer', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  key: { type: DataTypes.STRING(60), allowNull: false, unique: true },
  namePl: { type: DataTypes.STRING, allowNull: false },
  nameEn: { type: DataTypes.STRING, allowNull: false },
  textPl: { type: DataTypes.TEXT, allowNull: false },
  textEn: { type: DataTypes.TEXT, allowNull: false },
  imageUrl: { type: DataTypes.STRING, allowNull: true },
  kind: { type: DataTypes.STRING(20), allowNull: false },
  value: { type: DataTypes.INTEGER, allowNull: false },
  weekday: { type: DataTypes.INTEGER, allowNull: true },
  beforeHour: { type: DataTypes.INTEGER, allowNull: true },
  minTickets: { type: DataTypes.INTEGER, allowNull: true },
  series: { type: DataTypes.STRING(20), allowNull: true },
  seatType: { type: DataTypes.STRING(20), allowNull: true },
  active: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
  position: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
}, { timestamps: false });
