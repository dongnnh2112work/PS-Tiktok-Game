import assert from 'node:assert/strict';
import {
  createSession,
  enterRound,
  onKeywordHit,
  applyDetected,
  norm,
  normWithoutNormalize,
  armWords,
  resultCopy,
  KEYWORDS,
} from './runtime_logic.mjs';

let passed = 0;
function test(name, fn) {
  try {
    fn();
    passed += 1;
    console.log('PASS ' + name);
  } catch (e) {
    console.error('FAIL ' + name);
    console.error(e);
    process.exitCode = 1;
  }
}

test('norm keeps accents + lowercase', () => {
  assert.equal(norm('  Tết '), 'tết');
  assert.equal(normWithoutNormalize('  Tết '), 'tết');
});

test('arm ALL_RUN includes T/S/M baseline order groups', () => {
  const all = armWords(['T', 'S', 'M'], 'ALL_RUN', 0);
  assert.deepEqual(
    all,
    ['tài', 'tết', 'tiền', 'tấn', 'sức', 'sung', 'sống', 'may', 'mạnh', 'mừng'],
  );
});

test('arm ACTIVE_ROUND only current letter', () => {
  assert.deepEqual(armWords(['T', 'S', 'M'], 'ACTIVE_ROUND', 1), KEYWORDS.S);
});

test('boundaries 4999 accept / 5000 reject for round 0', () => {
  const s = createSession();
  assert.equal(onKeywordHit(s, ['tết'], 4999)?.match, true);
  const s2 = createSession();
  assert.equal(onKeywordHit(s2, ['tết'], 5000), null);
  assert.equal(s2.qa.at(-1).reason, 'outside_round_window');
});

test('boundaries 5001 / 9999 / 10000 / 14999 / 15000', () => {
  let s = createSession();
  enterRound(s, 1);
  assert.equal(onKeywordHit(s, ['sung'], 5001)?.match, true);

  s = createSession();
  enterRound(s, 1);
  assert.equal(onKeywordHit(s, ['sung'], 9999)?.match, true);

  s = createSession();
  enterRound(s, 1);
  assert.equal(onKeywordHit(s, ['sung'], 10000), null);

  s = createSession();
  enterRound(s, 2);
  assert.equal(onKeywordHit(s, ['mạnh'], 14999)?.match, true);

  s = createSession();
  enterRound(s, 2);
  assert.equal(onKeywordHit(s, ['mạnh'], 15000), null);
});

test("['may'] at 5200 in ALL_RUN during S shows retry not T score", () => {
  const s = createSession({ armMode: 'ALL_RUN' });
  enterRound(s, 1); // S
  const fb = onKeywordHit(s, ['may'], 5200);
  assert.ok(fb);
  assert.equal(fb.match, false);
  assert.equal(fb.word, 'may');
  assert.equal(s.matches[1], false);
  assert.equal(s.matches[0], false);
});

test("['may'] at 5200 in ACTIVE_ROUND S is ignored (not armed)", () => {
  const s = createSession({ armMode: 'ACTIVE_ROUND' });
  enterRound(s, 1);
  const fb = onKeywordHit(s, ['may'], 5200);
  assert.equal(fb, null);
  assert.equal(s.qa.at(-1).reason, 'no_armed_keyword');
});

test("['tết','sung'] prefers current letter word", () => {
  const s = createSession();
  enterRound(s, 1);
  const fb = onKeywordHit(s, ['tết', 'sung'], 5200);
  assert.equal(fb.word, 'sung');
  assert.equal(fb.match, true);
});

test('empty array / unknown words / no invent', () => {
  const s = createSession();
  assert.equal(onKeywordHit(s, [], 100), null);
  assert.equal(onKeywordHit(s, ['hello'], 200), null);
  assert.equal(onKeywordHit(s, null, 300), null);
});

test('debounce same word 650ms; different correct word allowed', () => {
  const s = createSession();
  enterRound(s, 1);
  assert.equal(onKeywordHit(s, ['may'], 5200)?.match, false);
  assert.equal(onKeywordHit(s, ['may'], 5500), null); // debounce
  assert.equal(onKeywordHit(s, ['sung'], 5600)?.match, true);
});

test('late callback with stale token rejected (may@5200 after boundary bump)', () => {
  const s = createSession();
  // still in round 0 token
  const token = s.listenToken;
  const gen = s.callbackGen;
  enterRound(s, 1); // bumps token+gen
  const fb = applyDetected(s, token, ['may'], 5200, gen);
  assert.equal(fb, null);
  assert.ok(['stale_token', 'stale_generation'].includes(s.qa.at(-1).reason));
});

test('double match blocked; score once', () => {
  const s = createSession();
  assert.equal(onKeywordHit(s, ['tết'], 1000)?.match, true);
  assert.equal(onKeywordHit(s, ['tiền'], 2000), null);
  assert.equal(s.matches.filter(Boolean).length, 1);
});

test('correct after wrong retry', () => {
  const s = createSession();
  enterRound(s, 1);
  assert.equal(onKeywordHit(s, ['may'], 5200)?.match, false);
  assert.equal(onKeywordHit(s, ['sung'], 6000)?.match, true);
  assert.equal(s.matches[1], true);
});

test('replay clears via new session', () => {
  const a = createSession();
  onKeywordHit(a, ['tết'], 100);
  const b = createSession();
  assert.deepEqual(b.matches, [false, false, false]);
  assert.equal(b.listenToken, 1);
});

test('TIMED mode ignores keyword hits', () => {
  const s = createSession({ mode: 'TIMED' });
  assert.equal(onKeywordHit(s, ['tết'], 100), null);
});

test('result copy strings', () => {
  assert.equal(resultCopy(3), 'Dẻo miệng hết ý! · 3/3');
  assert.equal(resultCopy(2), 'Khéo chúc quá! · 2/3');
  assert.equal(resultCopy(1), 'Thử thêm lần nữa! · 1/3');
  assert.equal(resultCopy(0), 'Chưa nhận được từ khóa · 0/3');
});

test('clip-like round2 S hears may then sung', () => {
  const s = createSession({ armMode: 'ALL_RUN' });
  enterRound(s, 1);
  assert.equal(onKeywordHit(s, ['may'], 5200)?.match, false);
  assert.equal(onKeywordHit(s, ['sung'], 7000)?.match, true);
  enterRound(s, 2);
  assert.equal(onKeywordHit(s, ['may'], 11000)?.match, true);
  assert.equal(s.matches.filter(Boolean).length, 2);
});

test('first-letter law NOT applied — tài matches T even if sentence starts with C', () => {
  // Engine only returns keyword tokens, not full transcript; document limitation
  const s = createSession();
  const fb = onKeywordHit(s, ['tài'], 1000);
  assert.equal(fb.match, true);
});

console.log('---');
console.log('passed=' + passed);
