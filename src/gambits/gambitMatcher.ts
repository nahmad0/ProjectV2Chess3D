import type { GambitDefinition, TriggeredGambit } from '../types/chess.js';
import { GAMBIT_CATALOG } from './gambitCatalog.js';

function normalizeSan(san: string): string {
  // Strip check/mate symbols (+, #) for resilient matching across slight notation differences
  return san.trim().replace(/[+#?!]+$/g, '');
}

function prefixEquals(history: string[], pattern: string[]): boolean {
  if (history.length < pattern.length) return false;
  for (let i = 0; i < pattern.length; i++) {
    if (normalizeSan(history[i]) !== normalizeSan(pattern[i])) return false;
  }
  return true;
}

function exactEquals(history: string[], pattern: string[]): boolean {
  return history.length === pattern.length && prefixEquals(history, pattern);
}

/**
 * Checks whether the *latest* move in `sanHistory` completes any gambit trigger
 * or the first accepted capture move of an already-triggered gambit.
 */
export function matchLatestGambit(sanHistory: string[]): TriggeredGambit | null {
  if (sanHistory.length === 0) return null;
  const plyIndex = sanHistory.length - 1;

  // Prefer longest/most specific exact gambit match first (e.g., Fried Liver over Scotch)
  const ordered = [...GAMBIT_CATALOG].sort((a, b) => b.moves.length - a.moves.length);

  for (const gambit of ordered) {
    if (exactEquals(sanHistory, gambit.moves)) {
      return {
        gambit,
        plyIndex,
        isAcceptedFollowUp: false,
        triggerId: `${gambit.id}-main-${plyIndex}`,
      };
    }

    if (gambit.aliases) {
      for (const alias of gambit.aliases) {
        if (exactEquals(sanHistory, alias)) {
          return {
            gambit,
            plyIndex,
            isAcceptedFollowUp: false,
            triggerId: `${gambit.id}-alias-${plyIndex}`,
          };
        }
      }
    }
  }

  // Secondary check: accepted follow-up spark on the immediate next ply
  for (const gambit of ordered) {
    if (gambit.acceptedContinuation.length > 0) {
      const acceptedLine = [...gambit.moves, gambit.acceptedContinuation[0]];
      if (exactEquals(sanHistory, acceptedLine)) {
        return {
          gambit,
          plyIndex,
          isAcceptedFollowUp: true,
          triggerId: `${gambit.id}-accepted-${plyIndex}`,
        };
      }
    }
  }

  return null;
}

/**
 * Scans an entire game history and returns every gambit trigger keyed by 0-based ply index.
 */
export function scanHistoryGambits(sanHistory: string[]): Map<number, TriggeredGambit> {
  const result = new Map<number, TriggeredGambit>();
  for (let i = 1; i <= sanHistory.length; i++) {
    const slice = sanHistory.slice(0, i);
    const match = matchLatestGambit(slice);
    if (match) {
      result.set(i - 1, match);
    }
  }
  return result;
}

/**
 * Returns gambits whose opening line still matches the current `sanHistory` prefix.
 * Useful for Trainer hints and "Bot loves gambits" book selection.
 */
export function getCandidateGambits(sanHistory: string[]): GambitDefinition[] {
  return GAMBIT_CATALOG.filter((gambit) => {
    if (gambit.moves.length <= sanHistory.length) return false;
    return prefixEquals(gambit.moves, sanHistory);
  });
}

/**
 * Returns the recommended next SAN book move if the bot wants to steer into a gambit.
 */
export function pickGambitBookMove(
  sanHistory: string[],
  botColor: 'w' | 'b',
  rng: () => number = Math.random
): string | null {
  // Only steer into gambits belonging to botColor or early mutual lines (<= ply 8)
  if (sanHistory.length > 10) return null;
  const candidates = getCandidateGambits(sanHistory).filter((g) => g.color === botColor);
  if (candidates.length === 0) return null;

  // Pick randomly among valid candidate gambits
  const chosen = candidates[Math.floor(rng() * candidates.length)];
  return chosen.moves[sanHistory.length] ?? null;
}
