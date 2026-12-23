import type { ClockConfig, SidePreference } from '../types/chess';
import type {
  ClientMessage,
  OnlineRoomSnapshot,
  PublicRoomSummary,
  PreviousGame,
  RoomSeat,
  ServerMessage,
} from '../types/protocol';
import type { GameTransport, MoveIntent, TransportEvent } from '../types/transport';

export function resolveWsUrl(): string {
  const custom = import.meta.env.VITE_WS_URL as string | undefined;
  if (custom && custom.trim()) return custom.trim();
  if (typeof window === 'undefined') throw new Error('Set wsUrl outside a browser');
  const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
  return `${proto}//${window.location.host}${import.meta.env.BASE_URL}ws`;
}

function tokenStorageKey(roomCode: string): string {
  return `gambitchess:token:${roomCode.toUpperCase()}`;
}

export function loadRoomToken(roomCode: string): string | undefined {
  try {
    return localStorage.getItem(tokenStorageKey(roomCode)) ?? undefined;
  } catch {
    return undefined;
  }
}

export function saveRoomToken(roomCode: string, token: string | null): void {
  try {
    if (token) localStorage.setItem(tokenStorageKey(roomCode), token);
    else localStorage.removeItem(tokenStorageKey(roomCode));
  } catch {
    // ignore storage errors
  }
}

interface SavedSeat {
  code: string;
  side: RoomSeat;
  opponent: string;
  status: OnlineRoomSnapshot['status'];
  moves: number;
  updated: number;
}

const seatKey = 'gambitchess:seat:';

export function savedSeats(): SavedSeat[] {
  try {
    return Object.keys(localStorage).filter(k => k.startsWith('gambitchess:token:')).map(key => {
      const code = key.slice('gambitchess:token:'.length);
      const item = localStorage.getItem(seatKey + code);
      return item ? JSON.parse(item) as SavedSeat : {
        code, side: 'spectator' as const, opponent: '', status: 'waiting' as const, moves: 0, updated: 0
      };
    }).sort((a,b) => b.updated - a.updated);
  } catch { return []; }
}

export interface OnlineTransportOptions {
  wsUrl?: string;
}

/**
 * Full WebSocket GameTransport talking to our server-authoritative Node/K8s backend.
 * Handles automatic reconnect with seat token restoration, spectators, public rooms,
 * server clocks, draw offers, and rematches.
 */
export class OnlineTransport implements GameTransport {
  readonly id = 'online';
  readonly isRemote = true;

  private ws: WebSocket | null = null;
  private listeners = new Set<(event: TransportEvent) => void>();
  private queue: ClientMessage[] = [];
  private wsUrl: string;
  private disposed = false;
  private reconnectAttempts = 0;
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null;

  private currentRoomCode: string | null = null;
  private currentSeat: RoomSeat = 'spectator';
  private playerName = 'Guest';
  private sessionToken?: string;
  private lastSnapshot: OnlineRoomSnapshot | null = null;

  constructor(options: OnlineTransportOptions = {}) {
    this.wsUrl = options.wsUrl ?? resolveWsUrl();
    this.connect();
  }

  private emit(event: TransportEvent): void {
    for (const listener of this.listeners) {
      listener(event);
    }
  }

  private connect(): void {
    if (this.disposed) return;
    try {
      const ws = new WebSocket(this.wsUrl);
      this.ws = ws;

      ws.onopen = () => {
        this.reconnectAttempts = 0;
        // If we were already in a room, seamlessly restore our seat via saved token
        if (this.currentRoomCode) {
          this.rawSend({
            type: 'joinRoom',
            roomCode: this.currentRoomCode,
            name: this.playerName,
            playerToken: this.sessionToken ?? loadRoomToken(this.currentRoomCode),
          });
        }
        // Flush queued commands
        const pending = [...this.queue];
        this.queue = [];
        for (const msg of pending) this.rawSend(msg);
      };

      ws.onmessage = (event) => {
        try {
          const msg = JSON.parse(String(event.data)) as ServerMessage;
          this.handleServerMessage(msg);
        } catch {
          // ignore malformed messages
        }
      };

      ws.onerror = () => {
        // handled cleanly by onclose
      };

      ws.onclose = () => {
        this.ws = null;
        if (this.disposed) return;
        if (!this.currentRoomCode && !this.disposed) {
          this.emit({type: 'error', message: 'Cannot connect to the online server. Check your connection and retry.'});
          this.dispose();
          return;
        }
        if (this.lastSnapshot) {
          this.emit({
            type: 'state',
            fen: this.lastSnapshot.fen,
            history: this.lastSnapshot.history,
            lastMove: this.lastSnapshot.lastMove,
            outcome: this.lastSnapshot.outcome,
            peerStatus: 'reconnecting',
            onlineSnapshot: this.lastSnapshot,
            seat: this.currentSeat,
          });
        }
        const delay = Math.min(8000, 600 * Math.pow(1.6, this.reconnectAttempts++));
        this.reconnectTimer = setTimeout(() => this.connect(), delay);
      };
    } catch {
      this.emit({
        type: 'error',
        message: 'Could not connect to multiplayer server.',
      });
    }
  }

  private rawSend(msg: ClientMessage): void {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(msg));
    } else {
      // Never replay a stale move, draw or resignation on reconnect.
      if (!this.disposed && ['listRooms','createRoom','joinRoom'].includes(msg.type)) {
        this.queue.push(msg);
      }
    }
  }

  private emitSnapshot(snapshot: OnlineRoomSnapshot): void {
    const last = this.lastSnapshot;
    if (this.currentSeat !== 'spectator' && (last?.roomCode !== snapshot.roomCode ||
        last.status !== snapshot.status || last.history.length !== snapshot.history.length)) {
      const item: SavedSeat = {
        code: snapshot.roomCode,
        side: this.currentSeat,
        opponent: snapshot.players[this.currentSeat === 'w' ? 'b' : 'w']?.name ?? '',
        status: snapshot.status,
        moves: snapshot.history.length,
        updated: Date.now()
      };
      try { localStorage.setItem(seatKey + item.code, JSON.stringify(item)); } catch { /* Private browsing */ }
    }
    this.lastSnapshot = snapshot;
    const peerStatus: 'connected' | 'waiting' | 'disconnected' =
      !snapshot.players.w || !snapshot.players.b
        ? 'waiting'
        : snapshot.players.w.connected && snapshot.players.b.connected
        ? 'connected'
        : 'disconnected';

    this.emit({
      type: 'state',
      fen: snapshot.fen,
      history: snapshot.history,
      lastMove: snapshot.lastMove,
      outcome: snapshot.outcome,
      peerStatus,
      onlineSnapshot: snapshot,
      seat: this.currentSeat,
    });
  }

  private handleServerMessage(msg: ServerMessage): void {
    switch (msg.type) {
      case 'roomJoined':
        if (msg.previousGames?.length) {
          try {
            const items: PreviousGame[] = JSON.parse(localStorage.getItem('v2:finishes') || '[]');
            for (const game of msg.previousGames) {
              if (!items.some(item => item.mode === 'online' && item.result === game.result &&
                item.moves.join() === game.moves.join() && Math.abs(item.at - game.at) < 60000)) items.push(game);
            }
            localStorage.setItem('v2:finishes', JSON.stringify(items.sort((a,b) => b.at - a.at)));
            window.dispatchEvent(new Event('chess-history'));
          } catch { /* A full browser store doesn't prevent reconnecting. */ }
        }
        if (this.currentRoomCode !== msg.roomCode) this.sessionToken = undefined;
        this.sessionToken = msg.playerToken ?? this.sessionToken;
        this.currentRoomCode = msg.roomCode;
        this.currentSeat = msg.seat;
        if(msg.playerToken) saveRoomToken(msg.roomCode, msg.playerToken);
        this.emitSnapshot(msg.snapshot);
        if (msg.playerToken && loadRoomToken(msg.roomCode) !== msg.playerToken) {
          this.emit({type:'error', message:'Storage unavailable. Keep this tab open to retain your seat.'});
        }
        break;

      case 'state':
        this.emitSnapshot(msg.snapshot);
        break;

      case 'roomsList':
        this.emit({ type: 'roomsList', rooms: msg.rooms });
        break;

      case 'invalidMove':
        this.emit({
          type: 'invalidMove',
          from: msg.from,
          to: msg.to,
          reason: msg.reason,
        });
        break;

      case 'error':
        this.emit({ type: 'error', message: msg.message });
        break;

      case 'leftRoom':
        this.currentRoomCode = null;
        this.lastSnapshot = null;
        break;

      case 'pong':
        break;
    }
  }

  subscribe(listener: (event: TransportEvent) => void): () => void {
    this.listeners.add(listener);
    if (this.lastSnapshot) {
      listener({
        type: 'state',
        fen: this.lastSnapshot.fen,
        history: this.lastSnapshot.history,
        lastMove: this.lastSnapshot.lastMove,
        outcome: this.lastSnapshot.outcome,
        peerStatus: 'connected',
        onlineSnapshot: this.lastSnapshot,
        seat: this.currentSeat,
      });
    }
    return () => {
      this.listeners.delete(listener);
    };
  }

  // ===== Lobby helpers =====

  createRoom(params: {
    name: string;
    side: SidePreference;
    timeControl: ClockConfig;
    isPublic: boolean;
  }): void {
    this.playerName = params.name;
    this.rawSend({ type: 'createRoom', ...params });
  }

  joinRoom(params: { roomCode: string; name: string }): void {
    const code = params.roomCode.trim().toUpperCase();
    this.playerName = params.name;
    this.rawSend({
      type: 'joinRoom',
      roomCode: code,
      name: params.name,
      playerToken: loadRoomToken(code),
    });
  }

  requestRoomList(): void {
    this.rawSend({ type: 'listRooms' });
  }

  leaveRoom(): void {
    this.currentRoomCode = null;
    this.lastSnapshot = null;
    this.rawSend({ type: 'leaveRoom' });
  }

  send(intent: MoveIntent): void {
    switch (intent.type) {
      case 'move':
        this.rawSend({
          type: 'move',
          from: intent.from,
          to: intent.to,
          promotion: intent.promotion,
        });
        break;
      case 'resign':
        this.rawSend({ type: 'resign' });
        break;
      case 'offerDraw':
        this.rawSend({ type: 'offerDraw' });
        break;
      case 'acceptDraw':
        this.rawSend({ type: 'acceptDraw' });
        break;
      case 'declineDraw':
        this.rawSend({ type: 'declineDraw' });
        break;
      case 'rematch':
        this.rawSend({ type: 'rematch' });
        break;
      case 'undo':
      case 'reset':
        // Not allowed in server-authoritative online games
        break;
    }
  }

  getSeat(): RoomSeat {
    return this.currentSeat;
  }

  getRoomCode(): string | null {
    return this.currentRoomCode;
  }

  getPublicRoomsSnapshot(): PublicRoomSummary[] {
    return [];
  }

  dispose(): void {
    this.disposed = true;
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    this.listeners.clear();
    if (this.ws) {
      try {
        const ws = this.ws;
        if (ws.readyState === WebSocket.CONNECTING) ws.onopen = () => ws.close();
        else ws.close(1000, 'Left online mode');
      } catch {
        // ignore close errors
      }
      this.ws = null;
    }
  }
}
