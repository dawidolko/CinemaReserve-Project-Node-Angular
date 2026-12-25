/* One showing. `minutes` is the time on the screen: the length of the film, or of all films of a marathon with breaks. */
const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Screening = sequelize.define('Screening', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  startTime: { type: DataTypes.DATE, allowNull: false },
  minutes: { type: DataTypes.INTEGER, allowNull: true },
  price: { type: DataTypes.DECIMAL(10, 2), allowNull: false },
  format: { type: DataTypes.STRING(10), allowNull: false, defaultValue: '2D' },
  version: { type: DataTypes.STRING(20), allowNull: false, defaultValue: 'subtitles' },
}, {
  indexes: [
    { name: 'screenings_start', fields: ['startTime'] },
    { name: 'screenings_hall_start', fields: ['hallId', 'startTime'] },
    { name: 'screenings_movie_start', fields: ['movieId', 'startTime'] },
  ],
});

module.exports = Screening;
