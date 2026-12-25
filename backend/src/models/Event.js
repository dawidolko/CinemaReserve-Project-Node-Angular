/* A special showing: a series, a marathon or a school morning. Its films come through EventMovies, its times are screenings. */
const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

module.exports = sequelize.define('Event', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  slug: { type: DataTypes.STRING(80), allowNull: false, unique: true },
  kind: { type: DataTypes.STRING(20), allowNull: false },
  titlePl: { type: DataTypes.STRING, allowNull: false },
  titleEn: { type: DataTypes.STRING, allowNull: false },
  textPl: { type: DataTypes.TEXT, allowNull: false },
  textEn: { type: DataTypes.TEXT, allowNull: false },
  imageUrl: { type: DataTypes.STRING, allowNull: true },
  position: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
}, { timestamps: false });
