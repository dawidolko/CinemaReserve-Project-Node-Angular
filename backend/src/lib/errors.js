/*
 * Errors that a visitor may see. The code is what the frontend translates, the message is the English text for everybody
 * else. `route` wraps a handler, so a failed one answers with JSON and an unexpected error never leaks its text.
 */
class ApiError extends Error {
  constructor(status, code, message, extra = {}) {
    super(message);
    this.status = status;
    this.code = code;
    this.extra = extra;
  }
}

const answer = (res, error) => {
  if (error instanceof ApiError) return res.status(error.status).json({ error: error.message, code: error.code, ...error.extra });
  if (error.name === 'SequelizeUniqueConstraintError') return res.status(409).json({ error: 'This already exists.', code: 'exists' });
  if (error.name === 'SequelizeValidationError') return res.status(400).json({ error: error.message, code: 'invalid' });
  if (error.name === 'SequelizeForeignKeyConstraintError') return res.status(409).json({ error: 'Something else still uses this.', code: 'in_use' });
  if (/SQLITE_BUSY|ER_LOCK/.test(`${error.original?.code} ${error.message}`)) {
    return res.status(503).json({ error: 'Many people are booking now. Try again.', code: 'busy' });
  }
  console.error(error);
  res.status(500).json({ error: 'Something went wrong on the server.', code: 'server' });
};

const route = (handler) => async (req, res) => {
  try {
    await handler(req, res);
  } catch (error) {
    answer(res, error);
  }
};

module.exports = { ApiError, route };
