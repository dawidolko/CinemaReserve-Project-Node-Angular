/* Something sold at the bar. The price is in grosze. */
const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

module.exports = sequelize.define('BarItem', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  namePl: { type: DataTypes.STRING, allowNull: false },
  nameEn: { type: DataTypes.STRING, allowNull: false },
  textPl: { type: DataTypes.STRING, allowNull: true },
  textEn: { type: DataTypes.STRING, allowNull: true },
  category: { type: DataTypes.STRING(20), allowNull: false, defaultValue: 'snack' },
  price: { type: DataTypes.INTEGER, allowNull: false },
  imageUrl: { type: DataTypes.STRING, allowNull: true },
  active: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
  position: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
}, { timestamps: false });
