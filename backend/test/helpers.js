/* Starts the real application on a free port with a fresh SQLite file, so a test speaks HTTP like the frontend does. */
const fs = require('fs');
const os = require('os');
const path = require('path');

const start = async (env = {}) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'cinema-'));
  Object.assign(process.env, {
    DB_DIALECT: 'sqlite',
    DB_STORAGE: path.join(dir, 'test.sqlite'),
    JWT_SECRET: 'only-for-tests',
    ...env,
  });
  const log = console.log;
  console.log = () => {};
  await require('../src/seeders/seed')();
  console.log = log;

  const { sequelize } = require('../src/models');
  const server = require('../src/app').listen(0, '127.0.0.1');
  await new Promise((resolve) => server.once('listening', resolve));

  const call = async (method, url, { token, body, headers } = {}) => {
    const response = await fetch(`http://127.0.0.1:${server.address().port}${url}`, {
      method,
      headers: {
        ...(body && { 'Content-Type': 'application/json' }),
        ...(token && { Authorization: `Bearer ${token}` }),
        ...headers,
      },
      body: body && JSON.stringify(body),
    });
    const text = await response.text();
    const json = response.headers.get('content-type')?.includes('json');
    return { status: response.status, headers: response.headers, body: json ? JSON.parse(text) : text };
  };

  const stop = async () => {
    server.closeAllConnections();
    await new Promise((resolve) => server.close(resolve));
    await sequelize.close();
    fs.rmSync(dir, { recursive: true, force: true });
  };

  return { call, stop, sequelize };
};

module.exports = { start };
