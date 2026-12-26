/* The two dictionaries say the same things: equal keys, equal values to fill in, and every key the code asks for.
   FORMS: Polish has more plural forms than English, so a counted text is compared by its name without the
   form.
   missing: A name that ends with an underscore or a dot is the beginning of a key put together in the code. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');
const flat = (tree, prefix = '') => Object.entries(tree).flatMap(([key, value]) => (typeof value === 'object' ? flat(value, `${prefix}${key}.`) : [[prefix + key, value]]));
const words = Object.fromEntries(['pl', 'en'].map((lang) => [lang, new Map(flat(JSON.parse(read(`../src/i18n/${lang}.json`))))]));

const FORMS = { pl: ['one', 'few', 'many', 'other'], en: ['one', 'other'] };
const base = (key) => key.replace(/_(one|few|many|other)$/, '');
const counted = (lang) => new Set([...words[lang].keys()].filter((key) => key !== base(key)).map(base));

test('both dictionaries have the same keys', () => {
  const names = (lang) => [...new Set([...words[lang].keys()].map(base))].sort();
  assert.deepEqual(names('pl'), names('en'));
});

test('a counted text has every form of its language', () => {
  assert.deepEqual([...counted('pl')].sort(), [...counted('en')].sort());
  for (const lang of ['pl', 'en']) for (const key of counted(lang)) for (const form of FORMS[lang]) assert.ok(words[lang].has(`${key}_${form}`), `${lang}: ${key}_${form}`);
});

test('a text fills in the same values in both languages', () => {
  const holes = (text) => [...new Set(text.match(/\{\w+\}/g) ?? [])].filter((name) => name !== '{count}').sort();
  for (const [key, text] of words.pl) assert.deepEqual(holes(text), holes(words.en.get(key) ?? words.en.get(`${base(key)}_other`)), key);
});

test('no text is empty, has a long dash or a space too many', () => {
  for (const lang of ['pl', 'en']) for (const [key, text] of words[lang]) {
    assert.ok(text.trim(), `${lang}: ${key}`);
    assert.ok(!/[\u2013\u2014]| {2}|^\s|\s$/.test(text), `${lang}: ${key}: ${text}`);
  }
});

const root = new URL('../src/app/', import.meta.url);
const code = readdirSync(root, { recursive: true }).filter((name) => /\.(ts|html)$/.test(name)).map((name) => read(new URL(name, root).href)).join('\n');
const groups = new Set([...words.en.keys()].map((key) => key.split('.')[0]));

test('every key named in the code is in the dictionary', () => {
  const asked = [...code.matchAll(/'([a-z_]+)\.([a-z0-9_]+(?:\.[a-z0-9_]+)*)'/g)].filter(([, group]) => groups.has(group)).map(([, group, rest]) => `${group}.${rest}`);
  const known = new Set([...words.en.keys()].flatMap((key) => [key, base(key)]));
  const missing = [...new Set(asked)].filter((key) => !known.has(key) && !(key.endsWith('_') && [...known].some((other) => other.startsWith(key))));
  assert.deepEqual(missing, []);
});

test('no text lies in the dictionary unused', () => {
  const built = [...code.matchAll(/['"`]([a-z_]+\.(?:[a-z0-9_]+\.)*[a-z0-9_]*)(?:['"`]\s*\+|\$\{)/g)].map(([, start]) => start);
  const unused = [...new Set([...words.en.keys()].map(base))].filter((key) => !code.includes(`'${key}'`) && !built.some((start) => key.startsWith(start)) && !/^(meta|error)\./.test(key));
  assert.deepEqual(unused, []);
});

test('every error of the server has a text', () => {
  const backend = new URL('../../backend/src/', import.meta.url);
  const source = readdirSync(backend, { recursive: true }).filter((name) => name.endsWith('.js')).map((name) => read(new URL(name, backend).href)).join('\n');
  const codes = new Set([...source.matchAll(/ApiError\(\d+, '(\w+)'/g), ...source.matchAll(/code: '([a-z_]+)'/g)].map(([, code]) => code));
  assert.ok(codes.size > 20);
  assert.deepEqual([...codes].filter((code) => !words.en.has(`error.${code}`)), []);
});
