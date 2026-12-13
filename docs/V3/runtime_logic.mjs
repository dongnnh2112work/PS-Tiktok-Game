/**
 * Pure port of GameManager keyword + round lifecycle (V3).
 * Must stay aligned with PS_Game1_EH/Assets/Scripts/GameManager.ts
 */

export const KEYWORDS = {
  T: ['tài', 'tết', 'tiền', 'tấn'],
  S: ['sức', 'sung', 'sống'],
  M: ['may', 'mạnh', 'mừng'],
  P: ['phát', 'phúc', 'phú'],
  A: ['an'],
};

export function norm(s) {
  if (s == null) return '';
  let t = String(s).trim().toLowerCase();
  try {
    if (typeof t.normalize === 'function') t = t.normalize('NFC');
  } catch (_e) {}
  return t;
}

export function normWithoutNormalize(s) {
  if (s == null) return '';
  return String(s).trim().toLowerCase();
}

export function buildWordIndex(keywords = KEYWORDS) {
  const map = new Map();
  for (const letter of Object.keys(keywords)) {
    for (const w of keywords[letter]) map.set(norm(w), letter);
  }
  return map;
}

export function armWords(letters, mode, roundId, keywords = KEYWORDS) {
  if (mode === 'ACTIVE_ROUND') {
    const letter = letters[roundId];
    return (keywords[letter] || []).slice();
  }
  const all = [];
  for (const letter of letters) {
    for (const w of keywords[letter] || []) {
      if (!all.includes(w)) all.push(w);
    }
  }
  return all;
}

export function createSession(opts = {}) {
  const letters = opts.letters || ['T', 'S', 'M'];
  const armMode = opts.armMode || 'ALL_RUN';
  const wordToLetter = buildWordIndex();
  const armed = armWords(letters, armMode, 0);
  return {
    state: 'PLAY',
    mode: opts.mode || 'KEYWORD',
    letters,
    armMode,
    roundId: 0,
    listenToken: 1,
    callbackGen: 1,
    roundStartMs: 0,
    roundEndMs: 5000,
    roundPassed: false,
    matches: [false, false, false],
    lastWord: '',
    lastWordMs: -Infinity,
    playClockMs: 0,
    wordToLetter,
    armedWords: armed,
    armedSet: new Map(armed.map((w) => [norm(w), true])),
    qa: [],
  };
}

export function enterRound(session, ri) {
  session.listenToken += 1;
  session.callbackGen += 1;
  session.roundId = ri;
  session.roundPassed = false;
  session.roundStartMs = ri * 5000;
  session.roundEndMs = (ri + 1) * 5000;
  session.lastWord = '';
  session.lastWordMs = -Infinity;
  session.armedWords = armWords(session.letters, session.armMode, ri);
  session.armedSet = new Map(session.armedWords.map((w) => [norm(w), true]));
  return session;
}

/** Simulate KeywordHit handler: capture token/gen/clock then applyDetected */
export function onKeywordHit(session, raw, atMs) {
  const token = session.listenToken;
  const gen = session.callbackGen;
  session.playClockMs = atMs;
  return applyDetected(session, token, raw, atMs, gen);
}

export function applyDetected(session, id, raw, nowMs, gen) {
  const push = (chosen, accepted, reason, rawWords = []) => {
    session.qa.push({ nowMs, raw: rawWords, chosen, accepted, reason, round: session.roundId });
  };

  if (session.state !== 'PLAY' || session.mode !== 'KEYWORD') {
    push('', false, 'ignored_state');
    return null;
  }
  if (gen !== session.callbackGen) {
    push('', false, 'stale_generation');
    return null;
  }
  if (id !== session.listenToken || session.roundPassed) {
    push('', false, id !== session.listenToken ? 'stale_token' : 'already_matched');
    return null;
  }
  if (!Number.isFinite(nowMs) || nowMs < session.roundStartMs || nowMs >= session.roundEndMs) {
    push('', false, 'outside_round_window');
    return null;
  }

  const list = Array.isArray(raw) ? raw : typeof raw === 'string' ? raw.split(',') : [];
  const rawWords = list.filter((x) => typeof x === 'string');
  const words = [];
  for (const rw of rawWords) {
    const w = norm(rw);
    if (!w) continue;
    if (!session.armedSet.has(w)) continue;
    if (!words.includes(w)) words.push(w);
  }
  if (!words.length) {
    push('', false, 'no_armed_keyword', rawWords);
    return null;
  }

  const letter = session.letters[session.roundId];
  let word = words[0];
  for (const w of words) {
    if (session.wordToLetter.get(w) === letter) {
      word = w;
      break;
    }
  }

  if (word === session.lastWord && nowMs - session.lastWordMs < 650) {
    push(word, false, 'debounce_same_word', rawWords);
    return null;
  }
  session.lastWord = word;
  session.lastWordMs = nowMs;
  const match = session.wordToLetter.get(word) === letter;
  if (match) {
    session.roundPassed = true;
    session.matches[session.roundId] = true;
  }
  push(word, match, match ? 'accepted_match' : 'accepted_retry', rawWords);
  return { word, match, rawWords };
}

export function resultCopy(n) {
  if (n >= 3) return 'Dẻo miệng hết ý! · 3/3';
  if (n === 2) return 'Khéo chúc quá! · 2/3';
  if (n === 1) return 'Thử thêm lần nữa! · 1/3';
  return 'Chưa nhận được từ khóa · 0/3';
}
