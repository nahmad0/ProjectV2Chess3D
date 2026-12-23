import type { Color, PieceSymbol, Square } from 'chess.js';
import type { GameOutcome, MoveRecord, SessionConfig } from './chess';
import type { OnlineRoomSnapshot, PublicRoomSummary, RoomSeat } from './protocol';

/**
 * Multiplayer-ready intent messages sent from UI -> active GameTransport.
 */
export type MoveIntent =
  | { type: 'move'; from: Square; to: Square; promotion?: PieceSymbol }
  | { type: 'resign'; side: Color }
  | { type: 'offerDraw'; side: Color }
  | { type: 'acceptDraw' }
  | { type: 'declineDraw' }
  | { type: 'rematch' }
  | { type: 'undo' }
  | { type: 'reset'; config?: SessionConfig };

/**
 * Events emitted by any GameTransport back to the UI session hook.
 */
export type TransportEvent =
  | {
      type: 'state';
      fen: string;
      history: MoveRecord[];
      lastMove: MoveRecord | null;
      outcome: GameOutcome | null;
      isBotThinking?: boolean;
      peerStatus?: 'connected' | 'waiting' | 'disconnected' | 'reconnecting';
      onlineSnapshot?: OnlineRoomSnapshot;
      seat?: RoomSeat;
    }
  | {
      type: 'roomsList';
      rooms: PublicRoomSummary[];
    }
  | { type: 'invalidMove'; from: Square; to: Square; reason: string }
  | { type: 'drawOffered'; by: Color }
  | { type: 'error'; message: string };

export interface GameTransport {
  readonly id: string;
  readonly isRemote: boolean;
  subscribe(listener: (event: TransportEvent) => void): () => void;
  send(intent: MoveIntent): void;
  dispose(): void;
}
