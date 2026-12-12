import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createRequire } from 'node:module';

// Lightweight TS-free reimplementation mirroring logic/* for Node tests
const config = JSON.parse(fs.readFileSync(new URL('../config/game.json', import.meta.url), 'utf8'));

function normalizeFirstLetter(utterance) {
  const tokens = utterance.normalize('NFC').toLowerCase().match(/\p{L}+/gu) ?? [];
  if (!tokens.length) return null;
  return tokens[0][0].toLocaleUpperCase('vi-VN');
}

function matchInitial(utterance, target) {
  return normalizeFirstLetter(utterance) === target.normalize('NFC').toUpperCase();
}

function matchKeyword(utterance, target) {
  const list = config.keywords[target] ?? [];
  const tokens = utterance.normalize('NFC').toLowerCase().match(/\p{L}+/gu) ?? [];
  return tokens.some((t) => list.includes(t));
}

function roundIndex(t) {
  return Math.min(3, Math.floor(t / config.roundSec));
}

function shuffleTake(items, count, random) {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy.slice(0, count);
}

const cases = fs
  .readFileSync(new URL('./cases.csv', import.meta.url), 'utf8')
  .trim()
  .split(/\r?\n/)
  .slice(1);

let n = 0;
for (const row of cases) {
  const [id, target, , utterance, first, keyword] = row.split(',');
  assert.equal(Number(matchInitial(utterance, target)), +first, `initial ${id}`);
  assert.equal(Number(matchKeyword(utterance, target)), +keyword, `keyword ${id}`);
  n++;
}

for (const [t, expected] of [
  [0, 0],
  [4.999, 0],
  [5, 1],
  [9.999, 1],
  [10, 2],
  [14.999, 2],
  [15, 3],
  [18, 3],
]) {
  assert.equal(roundIndex(t), expected, `round ${t}`);
}

// Ă vs A distinction preserved by NFC + first grapheme
assert.equal(normalizeFirstLetter('Ăn ngon'), 'Ă');
assert.equal(matchInitial('Ăn ngon', 'A'), false);
assert.equal(matchInitial('An khang', 'A'), true);

const letters = Object.keys(config.keywords);
const taken = shuffleTake(letters, 3, () => 0.42);
assert.equal(taken.length, 3);
assert.equal(new Set(taken).size, 3);

console.log(`PASS: logic tests for ${n} CSV cases + timer + shuffle + diacritic edge.`);
