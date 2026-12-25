/*
 * One seat of a booking. `lockKey` is "screening:seat" while the seat is held or sold and empty afterwards. Its unique
 * index is the last word on selling a seat once: the database itself refuses the second row, whatever the code does.
 */
const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Reservation = sequelize.define('Reservation', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  status: { type: DataTypes.STRING(12), allowNull: false, defaultValue: 'confirmed' },
  ticketType: { type: DataTypes.STRING(12), allowNull: false, defaultValue: 'normal' },
  price: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
  lockKey: { type: DataTypes.STRING(40), allowNull: true },
}, {
  indexes: [
    { name: 'reservations_lock', unique: true, fields: ['lockKey'] },
    { name: 'reservations_screening', fields: ['screeningId'] },
    { name: 'reservations_booking', fields: ['bookingId'] },
  ],
});

Reservation.lockOf = (screeningId, seatId) => `${screeningId}:${seatId}`;

module.exports = Reservation;
