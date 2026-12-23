import type { Color, PieceSymbol, Square } from 'chess.js';
import type { ClockConfig, GameOutcome, MoveRecord, SidePreference } from './chess.js';

export type RoomSeat = Color | 'spectator';

export interface OnlinePlayerInfo {
  name: string;
  connected: boolean;
}

export interface OnlineClockState {
  w: number;
  b: number;
  active: Color | null;
  enabled: boolean;
}

export interface PublicRoomSummary {
  roomCode: string;
  hostName: string;
  hostColor: Color;
  timeControlLabel: string;
  initialSeconds: number;
  incrementSeconds: number;
  createdAt: number;
  spectatorCount: number;
}

export interface OnlineRoomSnapshot {
  roomCode: string;
  fen: string;
  history: MoveRecord[];
  lastMove: MoveRecord | null;
  outcome: GameOutcome | null;
  clocks: OnlineClockState;
  players: { w: OnlinePlayerInfo | null; b: OnlinePlayerInfo | null };
  spectatorCount: number;
  drawOfferedBy: Color | null;
  rematchRequestedBy: Color | null;
  status: 'waiting' | 'playing' | 'finished';
  timeControl: ClockConfig;
  isPublic: boolean;
}

export type ClientMessage =
  | {
      type: 'createRoom';
      name: string;
      side: SidePreference;
      timeControl: ClockConfig;
      isPublic: boolean;
    }
  | {
      type: 'joinRoom';
      roomCode: string;
      name: string;
      playerToken?: string;
    }
  | { type: 'listRooms' }
  | { type: 'move'; from: Square; to: Square; promotion?: PieceSymbol }
  | { type: 'resign' }
  | { type: 'offerDraw' }
  | { type: 'acceptDraw' }
  | { type: 'declineDraw' }
  | { type: 'rematch' }
  | { type: 'leaveRoom' }
  | { type: 'ping' };

export interface PreviousGame {
  at: number;
  mode: 'online';
  result: string;
  moves: string[];
}

export type ServerMessage =
  | {
      type: 'roomJoined';
      roomCode: string;
      seat: RoomSeat;
      playerToken: string | null;
      previousGames?: PreviousGame[];
      snapshot: OnlineRoomSnapshot;
    }
  | {
      type: 'state';
      snapshot: OnlineRoomSnapshot;
    }
  | {
      type: 'roomsList';
      rooms: PublicRoomSummary[];
    }
  | {
      type: 'invalidMove';
      from: Square;
      to: Square;
      reason: string;
    }
  | {
      type: 'error';
      code: string;
      message: string;
    }
  | {
      type: 'leftRoom';
    }
  | {
      type: 'pong';
      ts: number;
    };
