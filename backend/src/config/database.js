/*
 * The database connection. MySQL is the default, as in the Docker stack. DB_DIALECT=sqlite keeps everything in the one
 * file DB_STORAGE instead, which is how the public demo runs without a database server.
 */
const { Sequelize } = require('sequelize');

const sequelize = process.env.DB_DIALECT === 'sqlite'
  ? new Sequelize({
      dialect: 'sqlite',
      storage: process.env.DB_STORAGE || 'cinema.sqlite',
      logging: false,
    })
  : new Sequelize(
      process.env.DB_NAME || 'cinema_reserve',
      process.env.DB_USER || 'cinema_user',
      process.env.DB_PASSWORD || 'cinema_password',
      {
        host: process.env.DB_HOST || 'localhost',
        port: process.env.DB_PORT || 3306,
        dialect: 'mysql',
        logging: false,
        pool: {
          max: 10,
          min: 0,
          acquire: 30000,
          idle: 10000,
        },
      }
    );

module.exports = sequelize;
