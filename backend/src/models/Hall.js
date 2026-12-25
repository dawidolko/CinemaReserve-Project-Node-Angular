/* A hall of a cinema. `formats` lists what its projector can show ("2D,3D"); `large` marks a screen of the biggest size. */
const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Hall = sequelize.define('Hall', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  name: { type: DataTypes.STRING, allowNull: false },
  rows: { type: DataTypes.INTEGER, allowNull: false },
  seatsPerRow: { type: DataTypes.INTEGER, allowNull: false },
  formats: { type: DataTypes.STRING(40), allowNull: false, defaultValue: '2D' },
  large: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
});

module.exports = Hall;
