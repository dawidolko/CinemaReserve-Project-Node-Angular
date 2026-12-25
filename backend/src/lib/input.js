/* Checks of what comes with a request. Every number has a range and every list a length, so no request can grow. */
const { ApiError } = require('./errors');

const refuse = (name) => { throw new ApiError(400, 'invalid', `The value of "${name}" is not valid.`); };

const whole = (value, name, { min = 1, max = 2 ** 31 - 1 } = {}) => {
  const number = typeof value === 'string' && /^\d{1,10}$/.test(value) ? Number(value) : value;
  if (!Number.isInteger(number) || number < min || number > max) refuse(name);
  return number;
};

const list = (value, name, { min = 0, max }) => {
  if (!Array.isArray(value) || value.length < min || value.length > max) refuse(name);
  return value;
};

const oneOf = (value, name, allowed) => (allowed.includes(value) ? value : refuse(name));

const text = (value, name, { max = 255, optional = false } = {}) => {
  if (optional && (value === undefined || value === null || value === '')) return null;
  if (typeof value !== 'string' || !value.trim() || value.length > max) refuse(name);
  return value.trim();
};

const slugOf = (title) => String(title).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ł/gi, 'l')
  .toLowerCase().replace(/['’]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 80) || 'film';

/* A picture or a clip: a file of this site or an https address. */
const link = (value, name) => {
  const address = text(value, name, { optional: true });
  if (address && !/^(\/(?!\/)|https:\/\/)[^\s"'<>]+$/.test(address)) throw new ApiError(400, 'invalid', `The value of "${name}" is not valid.`);
  return address;
};

module.exports = { link, whole, list, oneOf, text, slugOf };
