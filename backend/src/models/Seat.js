/*
 * A seat. `number` is printed on the ticket, `col` is the place in the grid of the hall: an aisle is a column without a
 * seat, so two seats are neighbours only when their columns follow each other. Types: see lib/seats.js.
 */
const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Seat = sequelize.define('Seat', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  row: { type: DataTypes.INTEGER, allowNull: false },
  number: { type: DataTypes.INTEGER, allowNull: false },
  col: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
  seatType: { type: DataTypes.STRING(20), allowNull: false, defaultValue: 'standard' },
}, { timestamps: false });

module.exports = Seat;
