/*
 * Addresses of the pictures and clips in frontend/public/media. Each carries the hash of its file (media.json), so a
 * browser may keep it for a year and still gets a new one at once. After changing a file run `npm run media`.
 */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const ROOT = path.join(__dirname, '../../../frontend/public/media');
const LIST = path.join(__dirname, 'media.json');

const read = (folder = '') => fs.readdirSync(path.join(ROOT, folder), { withFileTypes: true }).flatMap((entry) => {
  const name = path.posix.join(folder, entry.name);
  if (entry.isDirectory()) return read(name);
  return /\.(webp|mp4)$/.test(name) ? [name] : [];
}).sort();
const hashes = () => Object.fromEntries(read().map((name) => [name, crypto.createHash('sha256').update(fs.readFileSync(path.join(ROOT, name))).digest('hex').slice(0, 8)]));

const list = fs.existsSync(LIST) ? JSON.parse(fs.readFileSync(LIST, 'utf8')) : {};

const media = (name) => {
  if (!list[name]) throw new Error(`frontend/public/media/${name} is not in media.json. Run "npm run media".`);
  return `/media/${name}?v=${list[name]}`;
};

module.exports = { media, hashes, list };
if (require.main === module) {
  fs.writeFileSync(LIST, `${JSON.stringify(hashes(), null, 2)}\n`);
}
