import { Chess } from 'chess.js';
import { describe, expect, it } from 'vitest';
import { GAMBIT_CATALOG } from './gambitCatalog';
import { getCandidateGambits, matchLatestGambit, scanHistoryGambits } from './gambitMatcher';

describe('gambitCatalog & gambitMatcher', () => {
  it('contains at least 50 unique gambits with valid fields', () => {
    expect(GAMBIT_CATALOG.length).toBeGreaterThanOrEqual(50);
    const ids = new Set(GAMBIT_CATALOG.map((g) => g.id));
    expect(ids.size).toBe(GAMBIT_CATALOG.length);
  });

  it.each(GAMBIT_CATALOG)('$name ($eco) moves and accepted continuation are 100% legal SAN', (gambit) => {
    const chess = new Chess();

    for (const san of gambit.moves) {
      const move = chess.move(san);
      expect(move, `Illegal gambit move ${san} in ${gambit.name}`).not.toBeNull();
    }

    const trigger = matchLatestGambit(chess.history());
    expect(trigger, `Failed to match ${gambit.name}`).not.toBeNull();
    expect(trigger?.gambit.id).toBe(gambit.id);
    expect(trigger?.isAcceptedFollowUp).toBe(false);

    // Check accepted continuation moves are also legal and first move sparks accepted follow-up
    for (let i = 0; i < gambit.acceptedContinuation.length; i++) {
      const san = gambit.acceptedContinuation[i];
      const move = chess.move(san);
      expect(move, `Illegal accepted move ${san} in ${gambit.name}`).not.toBeNull();

      if (i === 0) {
        const accepted = matchLatestGambit(chess.history());
        expect(accepted?.gambit.id).toBe(gambit.id);
        expect(accepted?.isAcceptedFollowUp).toBe(true);
      }
    }
  });

  it('does not falsely match an ordinary quiet opening', () => {
    const match = matchLatestGambit(['e4', 'e6', 'd4', 'd5', 'Nc3', 'Nf6']);
    expect(match).toBeNull();
  });

  it('scans full history and returns triggers keyed by ply index', () => {
    const history = ['d4', 'd5', 'c4', 'dxc4'];
    const map = scanHistoryGambits(history);
    expect(map.get(2)?.gambit.id).toBe('queens-gambit');
    expect(map.get(2)?.isAcceptedFollowUp).toBe(false);
    expect(map.get(3)?.gambit.id).toBe('queens-gambit');
    expect(map.get(3)?.isAcceptedFollowUp).toBe(true);
  });

  it('returns candidate gambits for opening prefixes', () => {
    const candidates = getCandidateGambits(['d4', 'Nf6', 'c4']);
    const ids = candidates.map((g) => g.id);
    expect(ids).toContain('budapest-gambit');
    expect(ids).toContain('benko-gambit');
  });
});

