import { GAME_CONFIG } from './gameConfig';

/** KEYWORD mode: exact token match against the current letter's keyword list. */
export function matchKeyword(
  utterance: string,
  target: string,
  keywords: Record<string, string[]> = GAME_CONFIG.keywords,
): boolean {
  const list = keywords[target] ?? [];
  const tokens =
    utterance.normalize('NFC').toLowerCase().match(/\p{L}+/gu) ?? [];
  return tokens.some((t) => list.includes(t));
}

export function keywordsFor(target: string): string[] {
  return [...(GAME_CONFIG.keywords[target] ?? [])];
}
