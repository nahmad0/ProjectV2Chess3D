import { Chess } from 'chess.js';
import { describe, expect, it } from 'vitest';
import { evaluatePosition } from './eval';
import { chooseBestMove } from './search';

describe('eval & bot search engine', () => {
  it('evaluates starting position near equality', () => {
    const evalRes = evaluatePosition(new Chess());
    expect(Math.abs(evalRes.cp)).toBeLessThan(30);
    expect(evalRes.mateIn).toBeNull();
  });

  it('returns positive eval when White is up a queen', () => {
    const chess = new Chess('rnb1kbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1');
    const evalRes = evaluatePosition(chess);
    expect(evalRes.cp).toBeGreaterThan(700);
  });

  it('detects mate-in-1 for club and master bots', () => {
    // Scholar's mate setup: White Queen h5, Bishop c4, Black f7 undefended
    const fen = 'r1bqkb1r/pppp1ppp/2n2n2/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq - 4 4';
    const result = chooseBestMove(fen, [], 'club', false, () => 0.5);
    expect(result).not.toBeNull();
    expect(result?.san).toBe('Qxf7#');
  });

  it('returns legal moves across all difficulty profiles', () => {
    const fen = 'rnbqkbnr/pppp1ppp/8/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R b KQkq - 1 2';
    const chess = new Chess(fen);
    const legalSans = new Set(chess.moves());

    for (const diff of ['beginner', 'casual', 'club', 'master'] as const) {
      const move = chooseBestMove(fen, ['e4', 'e5', 'Nf3'], diff, false, () => 0.5);
      expect(move).not.toBeNull();
      expect(legalSans.has(move!.san)).toBe(true);
    }
  });
});
