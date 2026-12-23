import { Chess, type Color } from 'chess.js';
import type { GameOutcome, MoveRecord } from '../types/chess';
import type { GameTransport, MoveIntent, TransportEvent } from '../types/transport';
import { scanHistoryGambits } from '../gambits/gambitMatcher';

export function deriveOutcome(chess: Chess): GameOutcome | null {
  if (chess.isCheckmate()) {
    const winner: Color = chess.turn() === 'w' ? 'b' : 'w';
    return {
      winner,
      reason: 'checkmate',
      message: `${winner === 'w' ? 'White' : 'Black'} wins by checkmate!`,
    };
  }
  if (chess.isStalemate()) {
    return { winner: 'draw', reason: 'stalemate', message: 'Draw by stalemate' };
  }
  if (chess.isThreefoldRepetition()) {
    return { winner: 'draw', reason: 'threefold', message: 'Draw by threefold repetition' };
  }
  if (chess.isInsufficientMaterial()) {
    return { winner: 'draw', reason: 'insufficient', message: 'Draw by insufficient material' };
  }
  if (chess.isDraw()) {
    return { winner: 'draw', reason: 'fifty-move', message: 'Draw by 50-move rule' };
  }
  return null;
}

export function buildMoveHistory(chess: Chess): MoveRecord[] {
  const verbose = chess.history({ verbose: true });
  const replay = new Chess();
  const sans = verbose.map((m) => m.san);
  const gambitMap = scanHistoryGambits(sans);

  return verbose.map((m, idx) => {
    replay.move({ from: m.from, to: m.to, promotion: m.promotion });
    const trigger = gambitMap.get(idx);
    return {
      ply: idx,
      san: m.san,
      uci: `${m.from}${m.to}${m.promotion ?? ''}`,
      from: m.from,
      to: m.to,
      color: m.color,
      piece: m.piece,
      captured: m.captured,
      promotion: m.promotion,
      flags: m.flags,
      fen: replay.fen(),
      gambitTrigger: trigger
        ? {
            gambitId: trigger.gambit.id,
            gambitName: trigger.gambit.name,
            eco: trigger.gambit.eco,
            color: trigger.gambit.accentPrimary,
            isAcceptedFollowUp: trigger.isAcceptedFollowUp,
          }
        : undefined,
    };
  });
}

/**
 * Local single-device transport used for Pass-and-Play and Explorer playback.
 */
export class LocalTransport implements GameTransport {
  readonly id: string = 'local';
  readonly isRemote = false;

  protected chess = new Chess();
  protected outcome: GameOutcome | null = null;
  private listeners = new Set<(event: TransportEvent) => void>();

  constructor(initialFen?: string, moves: string[] = []) {
    for (const san of moves) this.chess.move(san);
    if (initialFen) {
      this.chess.load(initialFen);
    }
  }

  subscribe(listener: (event: TransportEvent) => void): () => void {
    this.listeners.add(listener);
    listener(this.createStateEvent());
    return () => {
      this.listeners.delete(listener);
    };
  }

  protected emit(event: TransportEvent): void {
    for (const listener of this.listeners) {
      listener(event);
    }
  }

  protected createStateEvent(extra?: { isBotThinking?: boolean }): TransportEvent {
    const history = buildMoveHistory(this.chess);
    return {
      type: 'state',
      fen: this.chess.fen(),
      history,
      lastMove: history.length > 0 ? history[history.length - 1] : null,
      outcome: this.outcome,
      ...extra,
    };
  }

  protected broadcastState(extra?: { isBotThinking?: boolean }): void {
    this.emit(this.createStateEvent(extra));
  }

  send(intent: MoveIntent): void {
    switch (intent.type) {
      case 'move': {
        if (this.outcome) {
          this.emit({ type: 'invalidMove', from: intent.from, to: intent.to, reason: 'Game already over' });
          return;
        }
        try {
          const moved = this.chess.move({
            from: intent.from,
            to: intent.to,
            promotion: intent.promotion ?? 'q',
          });
          if (!moved) {
            this.emit({ type: 'invalidMove', from: intent.from, to: intent.to, reason: 'Illegal move' });
            return;
          }
          this.outcome = deriveOutcome(this.chess);
          this.broadcastState();
        } catch {
          this.emit({ type: 'invalidMove', from: intent.from, to: intent.to, reason: 'Illegal move' });
        }
        break;
      }
      case 'resign': {
        if (this.outcome) return;
        const winner: Color = intent.side === 'w' ? 'b' : 'w';
        this.outcome = {
          winner,
          reason: 'resignation',
          message: `${intent.side === 'w' ? 'White' : 'Black'} resigned — ${winner === 'w' ? 'White' : 'Black'} wins!`,
        };
        this.broadcastState();
        break;
      }
      case 'offerDraw': {
        if (this.outcome) return;
        this.emit({ type: 'drawOffered', by: intent.side });
        break;
      }
      case 'acceptDraw': {
        if (this.outcome) return;
        this.outcome = {
          winner: 'draw',
          reason: 'agreement',
          message: 'Draw by mutual agreement',
        };
        this.broadcastState();
        break;
      }
      case 'undo': {
        const undone = this.chess.undo();
        if (undone) {
          this.outcome = null;
          this.broadcastState();
        }
        break;
      }
      case 'reset': {
        this.chess.reset();
        this.outcome = null;
        this.broadcastState();
        break;
      }
    }
  }

  getTurn(): Color {
    return this.chess.turn();
  }

  getFen(): string {
    return this.chess.fen();
  }

  getSanHistory(): string[] {
    return this.chess.history();
  }

  dispose(): void {
    this.listeners.clear();
  }
}
