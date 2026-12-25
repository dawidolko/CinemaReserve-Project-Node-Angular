/*
 * Runs `work` in a transaction that may write from its first moment. In MySQL the rows it locks decide who waits. SQLite
 * has one lock for the whole file, and connections that wait for it occupy the few threads its owner needs to finish,
 * so there the transactions of this process stand in a line instead.
 */
const { Transaction } = require('sequelize');
const sequelize = require('../config/database');

let last = Promise.resolve();

const inTransaction = (work) => {
  const run = () => sequelize.transaction({ type: Transaction.TYPES.IMMEDIATE }, work);
  if (sequelize.getDialect() !== 'sqlite') return run();
  const result = last.then(run);
  last = result.catch(() => {});
  return result;
};

module.exports = { inTransaction };
