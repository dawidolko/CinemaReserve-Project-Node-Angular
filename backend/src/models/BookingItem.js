/* One line of the bar in a booking, with the price of the day it was bought. */
const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

module.exports = sequelize.define('BookingItem', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  quantity: { type: DataTypes.INTEGER, allowNull: false },
  price: { type: DataTypes.INTEGER, allowNull: false },
}, { timestamps: false, indexes: [{ name: 'items_booking', fields: ['bookingId'] }] });
