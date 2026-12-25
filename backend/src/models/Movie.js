/*
 * A film. `title` and `description` are English, the fields ending in Pl are Polish. `premiereDate` is the first day in
 * our cinemas: a later day than today puts the film under "coming soon". `stills` is a JSON list of addresses, `formats`
 * and `versions` are lists separated by commas. `shownWith` lists the slugs of the films a short film is shown with.
 */
const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Movie = sequelize.define('Movie', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  slug: { type: DataTypes.STRING(80), allowNull: true, unique: true },
  title: { type: DataTypes.STRING, allowNull: false },
  titlePl: { type: DataTypes.STRING, allowNull: true },
  originalTitle: { type: DataTypes.STRING, allowNull: true },
  description: { type: DataTypes.TEXT, allowNull: false },
  descriptionPl: { type: DataTypes.TEXT, allowNull: true },
  posterUrl: { type: DataTypes.STRING, allowNull: true },
  stillUrl: { type: DataTypes.STRING, allowNull: true },
  stills: {
    type: DataTypes.TEXT,
    allowNull: true,
    get() { return JSON.parse(this.getDataValue('stills') || '[]'); },
    set(value) { this.setDataValue('stills', JSON.stringify(value || [])); },
  },
  duration: { type: DataTypes.INTEGER, allowNull: false },
  genre: { type: DataTypes.STRING, allowNull: false },
  director: { type: DataTypes.STRING, allowNull: false },
  cast: { type: DataTypes.STRING(500), allowNull: true },
  country: { type: DataTypes.STRING, allowNull: true },
  releaseDate: { type: DataTypes.DATEONLY, allowNull: false },
  premiereDate: { type: DataTypes.DATEONLY, allowNull: true },
  ageFrom: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
  series: { type: DataTypes.STRING(20), allowNull: true },
  formats: { type: DataTypes.STRING(40), allowNull: false, defaultValue: '2D' },
  versions: { type: DataTypes.STRING(60), allowNull: false, defaultValue: 'subtitles' },
  shownWith: { type: DataTypes.STRING, allowNull: true },
  trailerUrl: { type: DataTypes.STRING, allowNull: true },
});

module.exports = Movie;
