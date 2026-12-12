/** Constants mirrored from config/game.json for Effect House APJS (no JSON require). */
export const GAME_CONFIG = {
  durationSec: 15,
  roundSec: 5,
  debugOrder: ['P', 'S', 'T'] as const,
  secondOrder: ['A', 'M', 'P'] as const,
  keywords: {
    P: ['phát', 'phúc', 'phú'],
    S: ['sức', 'sung', 'sống'],
    T: ['tài', 'tiền', 'tấn'],
    A: ['an'],
    M: ['may', 'mạnh', 'mừng'],
  } as Record<string, string[]>,
  maxEnvelopes: 6,
};

export type PlayMode = 'TIMED' | 'KEYWORD' | 'INITIAL' | 'QA';
export type GameState = 'READY' | 'PLAY' | 'RESULT';
