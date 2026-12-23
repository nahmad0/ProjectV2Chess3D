import type { Color } from 'chess.js';
import type { BotDifficulty } from '../types/chess';
import type { MoveIntent } from '../types/transport';
import { deriveOutcome, LocalTransport } from './localTransport';
import type { SearchResult } from '../engine/search';

export interface BotTransportOptions {
  playerColor: Color;
  difficulty: BotDifficulty;
  preferGambits: boolean;
}

/**
 * LocalTransport subclass that responds on the bot's turn using an off-main-thread Web Worker.
 */
export class BotTransport extends LocalTransport {
  override readonly id = 'bot';
  private worker: Worker | null = null;
  private options: BotTransportOptions;
  private requestSeq = 0;
  private pendingTimer: ReturnType<typeof setTimeout> | null = null;
  private disposed = false;

  constructor(options: BotTransportOptions, moves: string[] = []) {
    super(undefined, moves);
    this.options = options;
    this.initWorker();
    // If player picked Black, bot moves first
    if (this.options.playerColor !== this.chess.turn()) {
      this.scheduleBotMove(520);
    }
  }

  private initWorker(): void {
    if (typeof Worker === 'undefined') return;
    this.worker = new Worker(new URL('../engine/botWorker.ts', import.meta.url), {
      type: 'module',
    });
    this.worker.onmessage = (
      event: MessageEvent<{ requestId: number; result: SearchResult | null; error: string | null }>
    ) => {
      if (this.disposed || event.data.requestId !== this.requestSeq) return;
      if (this.outcome || this.chess.turn() === this.options.playerColor) {
        this.broadcastState({ isBotThinking: false });
        return;
      }

      const move = event.data.result;
      if (move) {
        this.chess.move({
          from: move.from,
          to: move.to,
          promotion: move.promotion ?? 'q',
        });
        this.outcome = deriveOutcome(this.chess);
      }
      this.broadcastState({ isBotThinking: false });
    };
  }

  updateOptions(next: Partial<BotTransportOptions>): void {
    this.options = { ...this.options, ...next };
  }

  private clearPending(): void {
    if (this.pendingTimer) {
      clearTimeout(this.pendingTimer);
      this.pendingTimer = null;
    }
    this.requestSeq++;
  }

  private scheduleBotMove(delayMs = 340): void {
    if (this.disposed || this.outcome) return;
    if (this.chess.turn() === this.options.playerColor) return;

    this.clearPending();
    const activeReq = this.requestSeq;
    this.broadcastState({ isBotThinking: true });

    this.pendingTimer = setTimeout(() => {
      if (this.disposed || activeReq !== this.requestSeq || this.outcome) return;
      if (!this.worker) return;
      this.worker.postMessage({
        requestId: activeReq,
        fen: this.chess.fen(),
        sanHistory: this.chess.history(),
        difficulty: this.options.difficulty,
        preferGambits: this.options.preferGambits,
      });
    }, delayMs);
  }

  override send(intent: MoveIntent): void {
    if (intent.type === 'move') {
      // Ignore user moves while it is the bot's turn
      if (this.chess.turn() !== this.options.playerColor && !this.outcome) {
        return;
      }
      super.send(intent);
      if (!this.outcome && this.chess.turn() !== this.options.playerColor) {
        this.scheduleBotMove(380);
      }
      return;
    }

    if (intent.type === 'undo') {
      this.clearPending();
      // Undo both bot reply and player's move when possible so it's the player's turn again
      this.chess.undo();
      if (this.chess.turn() !== this.options.playerColor) {
        this.chess.undo();
      }
      this.outcome = null;
      this.broadcastState({ isBotThinking: false });
      return;
    }

    if (intent.type === 'reset') {
      this.clearPending();
      if (intent.config) {
        this.options = {
          playerColor: intent.config.playerColor,
          difficulty: intent.config.botDifficulty,
          preferGambits: intent.config.botLovesGambits,
        };
      }
      super.send(intent);
      if (this.options.playerColor !== this.chess.turn()) {
        this.scheduleBotMove(500);
      }
      return;
    }

    if (intent.type === 'resign') {
      this.clearPending();
      super.send(intent);
      return;
    }

    super.send(intent);
  }

  override dispose(): void {
    this.disposed = true;
    this.clearPending();
    if (this.worker) {
      this.worker.terminate();
      this.worker = null;
    }
    super.dispose();
  }
}
