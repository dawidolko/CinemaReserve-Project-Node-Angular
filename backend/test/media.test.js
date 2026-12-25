/* Every picture and clip has its author, source and licence, and an address with the hash of the file. */
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { hashes, list } = require('../src/seeders/media');

const media = path.join(__dirname, '../../frontend/public/media');
const read = (name) => JSON.parse(fs.readFileSync(path.join(media, name, 'credits.json'), 'utf8'));

test('the list of hashes is up to date (npm run media)', () => assert.deepEqual(list, hashes()));

test('each file is credited once and each credit has its file', () => {
  const credits = [...read('films').films.flatMap((film) => film.files), ...read('photos').photos];
  assert.deepEqual(credits.map((entry) => entry.file.replace('/media/', '')).sort(), Object.keys(list).sort());
  for (const entry of credits) {
    assert.ok(entry.title && entry.author, entry.file);
    assert.match(entry.source, /^https:\/\/commons\.wikimedia\.org\/wiki\/File:/, entry.file);
    assert.ok(entry.licence === 'public domain' || (/^(CC|FAL)/.test(entry.licence) && entry.licenceUrl?.startsWith('https://')), entry.file);
  }
});

test('the facts of the films agree with the programme', () => {
  const films = require('../src/seeders/films.json');
  assert.deepEqual(
    read('films').films.map(({ slug, title, year, minutes, director }) => [slug, title, year, minutes, director]),
    films.map((film) => [film.slug, film.title, Number(film.releaseDate.slice(0, 4)), film.duration, film.director]),
  );
});
