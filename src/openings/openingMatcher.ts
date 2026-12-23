import type { ActiveOpeningInfo, OpeningDefinition } from '../types/chess';
import { GAMBIT_CATALOG } from '../gambits/gambitCatalog';
import { OPENING_CATALOG } from './openingCatalog';

function norm(san: string): string {
  return san.trim().replace(/[+#?!]+$/g, '');
}

function exactMatches(history: string[], pattern: string[]): boolean {
  if (history.length !== pattern.length) return false;
  for (let i = 0; i < pattern.length; i++) {
    if (norm(history[i]) !== norm(pattern[i])) return false;
  }
  return true;
}

function prefixMatches(history: string[], pattern: string[]): boolean {
  if (history.length < pattern.length) return false;
  for (let i = 0; i < pattern.length; i++) {
    if (norm(history[i]) !== norm(pattern[i])) return false;
  }
  return true;
}

/**
 * Returns a non-gambit opening that was *just* reached on the latest move.
 */
export function matchLatestOpening(sanHistory: string[]): OpeningDefinition | null {
  if (sanHistory.length === 0) return null;
  for (const opening of OPENING_CATALOG) {
    if (exactMatches(sanHistory, opening.moves)) {
      return opening;
    }
  }
  return null;
}

/**
 * Returns the deepest recognized opening or gambit matching the prefix of `sanHistory`.
 * Powers the live Chess.com-style Opening Badge throughout the opening phase.
 */
export function getCurrentOpening(sanHistory: string[]): ActiveOpeningInfo | null {
  if (sanHistory.length === 0) return null;

  let best: ActiveOpeningInfo | null = null;

  for (const opening of OPENING_CATALOG) {
    if (prefixMatches(sanHistory, opening.moves)) {
      if (!best || opening.moves.length >= best.plyLength) {
        best = {
          id: opening.id,
          name: opening.name,
          eco: opening.eco,
          isGambit: false,
          accentColor: opening.accentColor,
          tagline: opening.tagline,
          plyLength: opening.moves.length,
          voiceLine: opening.voiceLine,
          focusSquares: opening.focusSquares,
        };
      }
    }
  }

  for (const gambit of GAMBIT_CATALOG) {
    if (prefixMatches(sanHistory, gambit.moves)) {
      if (!best || gambit.moves.length >= best.plyLength) {
        best = {
          id: gambit.id,
          name: gambit.name,
          eco: gambit.eco,
          isGambit: true,
          accentColor: gambit.accentPrimary,
          tagline: gambit.tagline,
          plyLength: gambit.moves.length,
          voiceLine: gambit.voiceLine,
          focusSquares: gambit.focusSquares,
        };
      }
    }
  }

  return best;
}
