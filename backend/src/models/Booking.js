/*
 * One order: seats of one showing, the bar and the price. It starts as "held" and frees its seats at `expiresAt` unless
 * it is paid first. `code` is long and random, because whoever has it can open the ticket without an account. Amounts
 * are whole grosze and are always computed by lib/prices.js, never taken from a request.
 * money: A function, because Sequelize writes the name of the column into the object it gets.
 */
const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const money = () => ({ type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 });

const Booking = sequelize.define('Booking', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  code: { type: DataTypes.STRING(32), allowNull: false, unique: true },
  status: { type: DataTypes.STRING(12), allowNull: false, defaultValue: 'held' },
  expiresAt: { type: DataTypes.DATE, allowNull: true },
  paidAt: { type: DataTypes.DATE, allowNull: true },
  ticketsTotal: money(),
  barTotal: money(),
  discount: money(),
  total: money(),
  offerKey: { type: DataTypes.STRING(60), allowNull: true },
}, {
  indexes: [
    { name: 'bookings_status_expires', fields: ['status', 'expiresAt'] },
    { name: 'bookings_user', fields: ['userId', 'createdAt'] },
    { name: 'bookings_screening', fields: ['screeningId'] },
  ],
});

module.exports = Booking;
