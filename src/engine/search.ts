import { Chess, type Move, type PieceSymbol, type Square } from 'chess.js';
import { BOT_PROFILES, type BotDifficulty } from '../types/chess';
import { pickGambitBookMove } from '../gambits/gambitMatcher';
import { evaluateStatic, getPieceValue, MATE_SCORE } from './eval';

export interface SearchResult {
  from: Square;
  to: Square;
  promotion?: PieceSymbol;
  san: string;
  uci: string;
  score: number;
  usedBook: boolean;
}

function scoreMoveOrdering(move: Move): number {
  let score = 0;
  if (move.captured) {
    // MVV-LVA: prefer capturing high value piece with low value piece
    score += 10000 + getPieceValue(move.captured) * 10 - getPieceValue(move.piece);
  }
  if (move.promotion) {
    score += 9000 + getPieceValue(move.promotion);
  }
  if (move.san.includes('+')) score += 450;
  if (move.san.includes('#')) score += 100000;
  if (move.flags.includes('k') || move.flags.includes('q')) score += 120;
  return score;
}

function orderMoves(moves: Move[]): Move[] {
  return moves.sort((a, b) => scoreMoveOrdering(b) - scoreMoveOrdering(a));
}

function quiescence(
  chess: Chess,
  alpha: number,
  beta: number,
  depthLeft: number,
  deadline: number
): number {
  if (performance.now() > deadline) {
    return evaluateStatic(chess) * (chess.turn() === 'w' ? 1 : -1);
  }

  const standPat = evaluateStatic(chess) * (chess.turn() === 'w' ? 1 : -1);
  if (standPat >= beta) return beta;
  if (standPat > alpha) alpha = standPat;
  if (depthLeft <= 0) return standPat;

  const captures = orderMoves(
    chess.moves({ verbose: true }).filter((m) => Boolean(m.captured) || Boolean(m.promotion))
  );

  for (const move of captures) {
    chess.move(move);
    const score = -quiescence(chess, -beta, -alpha, depthLeft - 1, deadline);
    chess.undo();

    if (score >= beta) return beta;
    if (score > alpha) alpha = score;
  }

  return alpha;
}

function negamax(
  chess: Chess,
  depth: number,
  alpha: number,
  beta: number,
  plyFromRoot: number,
  deadline: number
): number {
  if (chess.isCheckmate()) {
    return -MATE_SCORE + plyFromRoot;
  }
  if (chess.isDraw() || chess.isStalemate() || chess.isThreefoldRepetition() || chess.isInsufficientMaterial()) {
    return 0;
  }
  if (depth <= 0) {
    return quiescence(chess, alpha, beta, 3, deadline);
  }
  if (performance.now() > deadline) {
    return evaluateStatic(chess) * (chess.turn() === 'w' ? 1 : -1);
  }

  const moves = orderMoves(chess.moves({ verbose: true }));
  let best = -Infinity;

  for (const move of moves) {
    chess.move(move);
    const score = -negamax(chess, depth - 1, -beta, -alpha, plyFromRoot + 1, deadline);
    chess.undo();

    if (score > best) best = score;
    if (score > alpha) alpha = score;
    if (alpha >= beta) break;
  }

  return best;
}

/**
 * Picks the best move for the current position according to the selected bot difficulty.
 * Optionally steers into iconic gambit openings when `preferGambits` is true.
 */
export function chooseBestMove(
  fen: string,
  sanHistory: string[],
  difficulty: BotDifficulty,
  preferGambits: boolean = true,
  rng: () => number = Math.random
): SearchResult | null {
  const chess = new Chess(fen);
  const legalMoves = chess.moves({ verbose: true });
  if (legalMoves.length === 0) return null;

  const profile = BOT_PROFILES[difficulty];

  // Try gambit opening book first when enabled
  if (preferGambits && sanHistory.length <= 10) {
    const bookSan = pickGambitBookMove(sanHistory, chess.turn(), rng);
    if (bookSan) {
      const normalized = bookSan.replace(/[+#]+$/g, '');
      const matching = legalMoves.find((m) => m.san.replace(/[+#]+$/g, '') === normalized);
      if (matching) {
        return {
          from: matching.from,
          to: matching.to,
          promotion: matching.promotion,
          san: matching.san,
          uci: `${matching.from}${matching.to}${matching.promotion ?? ''}`,
          score: 0,
          usedBook: true,
        };
      }
    }
  }

  // Optional friendly blunder for lower difficulty levels
  if (profile.blunderChance > 0 && rng() < profile.blunderChance) {
    const pick = legalMoves[Math.floor(rng() * legalMoves.length)];
    return {
      from: pick.from,
      to: pick.to,
      promotion: pick.promotion,
      san: pick.san,
      uci: `${pick.from}${pick.to}${pick.promotion ?? ''}`,
      score: 0,
      usedBook: false,
    };
  }

  const ordered = orderMoves(legalMoves);
  const deadline = performance.now() + profile.timeBudgetMs;
  const scoredMoves: { move: Move; score: number }[] = [];

  for (const move of ordered) {
    chess.move(move);
    const baseScore = -negamax(
      chess,
      Math.max(0, profile.depth - 1),
      -MATE_SCORE * 2,
      MATE_SCORE * 2,
      1,
      deadline
    );
    chess.undo();

    // Add gentle human-like noise scaled by difficulty
    const noise = profile.randomnessCp > 0 ? (rng() * 2 - 1) * profile.randomnessCp : 0;
    scoredMoves.push({ move, score: baseScore + noise });
  }

  scoredMoves.sort((a, b) => b.score - a.score);
  const best = scoredMoves[0];

  return {
    from: best.move.from,
    to: best.move.to,
    promotion: best.move.promotion,
    san: best.move.san,
    uci: `${best.move.from}${best.move.to}${best.move.promotion ?? ''}`,
    score: best.score,
    usedBook: false,
  };
}
