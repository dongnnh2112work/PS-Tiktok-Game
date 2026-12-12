/**
 * INITIAL mode first-letter matcher (pure logic).
 * Requires a final Vietnamese transcript from native STT — not available in EH 5.17.0 APJS.
 * Do not call this with interim/partial results.
 */
export function normalizeFirstLetter(utterance: string): string | null {
  const tokens =
    utterance.normalize('NFC').toLowerCase().match(/\p{L}+/gu) ?? [];
  if (tokens.length === 0) return null;
  const first = tokens[0][0];
  // Preserve Vietnamese letter distinctions (A vs Ă vs Â) by uppercasing the grapheme.
  return first.toLocaleUpperCase('vi-VN');
}

export function matchInitialLetter(
  utterance: string,
  target: string,
): boolean {
  const letter = normalizeFirstLetter(utterance);
  if (letter == null) return false;
  return letter === target.normalize('NFC').toUpperCase();
}
