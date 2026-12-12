import { GAME_CONFIG } from './gameConfig';

export function roundIndex(elapsed: number, roundSec = GAME_CONFIG.roundSec): number {
  return Math.min(3, Math.floor(elapsed / roundSec));
}

export function clockSeconds(
  elapsed: number,
  durationSec = GAME_CONFIG.durationSec,
): number {
  return Math.ceil(Math.max(0, durationSec - elapsed));
}

export function isFinished(
  elapsed: number,
  durationSec = GAME_CONFIG.durationSec,
): boolean {
  return elapsed >= durationSec;
}
