/* One cinema of the network. `paper` is the colour of its tickets, which the frontend uses as the accent. */
const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Cinema = sequelize.define('Cinema', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  slug: { type: DataTypes.STRING(80), allowNull: false, unique: true },
  name: { type: DataTypes.STRING, allowNull: false },
  city: { type: DataTypes.STRING, allowNull: false },
  address: { type: DataTypes.STRING, allowNull: false, defaultValue: '' },
  paper: { type: DataTypes.STRING(20), allowNull: false, defaultValue: 'pink' },
  photoUrl: { type: DataTypes.STRING, allowNull: true },
  aboutPl: { type: DataTypes.TEXT, allowNull: true },
  aboutEn: { type: DataTypes.TEXT, allowNull: true },
  position: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
}, { timestamps: false });

module.exports = Cinema;
