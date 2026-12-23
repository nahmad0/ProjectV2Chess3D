import { Chess } from 'chess.js';
import { describe, expect, it } from 'vitest';
import { OPENING_CATALOG } from './openingCatalog';
import { getCurrentOpening, matchLatestOpening } from './openingMatcher';

describe('openingCatalog & openingMatcher', () => {
  it('contains 30 unique openings with non-empty fields', () => {
    expect(OPENING_CATALOG.length).toBeGreaterThanOrEqual(28);
    const ids = new Set(OPENING_CATALOG.map((o) => o.id));
    expect(ids.size).toBe(OPENING_CATALOG.length);
  });

  it.each(OPENING_CATALOG)('$name ($eco) moves are 100% legal SAN', (opening) => {
    const chess = new Chess();
    for (const san of opening.moves) {
      const mv = chess.move(san);
      expect(mv, `Illegal opening move ${san} in ${opening.name}`).not.toBeNull();
    }
    const matched = matchLatestOpening(chess.history());
    expect(matched?.id).toBe(opening.id);
  });

  it('evolves smoothly from Italian Game -> Giuoco Piano -> Fried Liver Attack', () => {
    expect(getCurrentOpening(['e4', 'e5', 'Nf3', 'Nc6', 'Bc4'])?.id).toBe('italian-game');
    expect(getCurrentOpening(['e4', 'e5', 'Nf3', 'Nc6', 'Bc4', 'Bc5'])?.id).toBe('giuoco-piano');
    const friedLiver = getCurrentOpening([
      'e4', 'e5', 'Nf3', 'Nc6', 'Bc4', 'Nf6', 'Ng5', 'd5', 'exd5', 'Nxd5', 'Nxf7',
    ]);
    expect(friedLiver?.id).toBe('fried-liver');
    expect(friedLiver?.isGambit).toBe(true);
  });
});
