/* A film on the list of a customer. It holds two numbers and nothing the customer wrote. */
const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

module.exports = sequelize.define('Watch', {
  userId: { type: DataTypes.INTEGER, primaryKey: true },
  movieId: { type: DataTypes.INTEGER, primaryKey: true },
}, { timestamps: false });
