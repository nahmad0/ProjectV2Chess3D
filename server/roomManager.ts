import { randomBytes, createHash } from 'node:crypto';
import { Chess, type Color, type PieceSymbol, type Square } from 'chess.js';
import type { ClockConfig, GameOutcome, MoveRecord, SidePreference } from '../src/types/chess.js';
import type {
  OnlineRoomSnapshot,
  PublicRoomSummary,
  PreviousGame,
  RoomSeat,
} from '../src/types/protocol.js';
import { scanHistoryGambits } from '../src/gambits/gambitMatcher.js';

const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

function deriveOutcome(chess: Chess): GameOutcome | null {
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

function buildMoveHistory(chess: Chess): MoveRecord[] {
  const verbose = chess.history({ verbose: true });
  const replay = new Chess();
  const gambitMap = scanHistoryGambits(verbose.map((m) => m.san));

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

function sanitizeName(raw: string): string {
  const cleaned = raw.replace(/\s+/g, ' ').trim().slice(0, 24);
  return cleaned.length > 0 ? cleaned : 'Guest';
}

function seatDigest(token: string) {
  return createHash('sha256').update(token).digest('hex');
}

interface PlayerSeat {
  name: string;
  digest: string;
  connectedSocketIds: Set<string>;
}

interface Room {
  previousGames?: PreviousGame[];
  code: string;
  chess: Chess;
  players: { w: PlayerSeat | null; b: PlayerSeat | null };
  hostColor: Color;
  spectators: Set<string>;
  timeControl: ClockConfig;
  clockRemainingMs: { w: number; b: number };
  lastClockTickMs: number | null;
  outcome: GameOutcome | null;
  drawOfferedBy: Color | null;
  rematchRequestedBy: Color | null;
  isPublic: boolean;
  createdAt: number;
  lastActivityAt: number;
}

export interface RoomManagerOptions {
  maxRooms?: number;
  roomTtlMs?: number;
  rng?: () => number;
  storage?: {
    read(code: string): string | null;
    write(code: string, data: string): void;
  };
}

export interface JoinResult {
  ok: true;
  roomCode: string;
  seat: RoomSeat;
  playerToken: string | null;
  snapshot: OnlineRoomSnapshot;
}

export interface ErrorResult {
  ok: false;
  code: string;
  message: string;
}

export interface MoveResult {
  ok: true;
  snapshot: OnlineRoomSnapshot;
}

export interface InvalidMoveResult {
  ok: false;
  reason: string;
}

/**
 * Pure server-authoritative multiplayer room manager.
 * Zero WebSocket coupling inside this class so it is 100% unit-testable.
 */
export class RoomManager {
  private rooms = new Map<string, Room>();
  private socketMembership = new Map<string, { roomCode: string; seat: RoomSeat }>();
  private readonly maxRooms: number;
  private readonly roomTtlMs: number;
  private readonly rng: () => number;

  private readonly storage: RoomManagerOptions['storage'];
  private readonly historyCache = new WeakMap<Chess, MoveRecord[]>();

  constructor(options: RoomManagerOptions = {}) {
    this.storage = options.storage;
    this.maxRooms = options.maxRooms ?? 500;
    this.roomTtlMs = options.roomTtlMs ?? 60 * 60 * 1000;
    this.rng = options.rng ?? (() => randomBytes(4).readUInt32BE() / 0x100000000);
  }

  private generateCode(): string {
    for (let attempt = 0; attempt < 20; attempt++) {
      let code = '';
      for (let i = 0; i < 6; i++) {
        code += CODE_ALPHABET[Math.floor(this.rng() * CODE_ALPHABET.length)];
      }
      if (!this.rooms.has(code) && !this.storage?.read(code)) return code;
    }
    return randomBytes(12).toString('hex').toUpperCase();
  }

  private generateToken(): string {
    return randomBytes(32).toString('hex');
  }

  private syncClocks(room: Room, now = Date.now()): boolean {
    if (!room.timeControl.initialSeconds || room.outcome) {
      room.lastClockTickMs = null;
      return false;
    }
    if (!room.players.w || !room.players.b) {
      room.lastClockTickMs = null;
      return false;
    }
    if (room.lastClockTickMs === null) {
      room.lastClockTickMs = now;
      return false;
    }

    const elapsed = Math.max(0, now - room.lastClockTickMs);
    room.lastClockTickMs = now;
    const turn = room.chess.turn();
    room.clockRemainingMs[turn] = Math.max(0, room.clockRemainingMs[turn] - elapsed);

    if (room.clockRemainingMs[turn] <= 0) {
      const winner: Color = turn === 'w' ? 'b' : 'w';
      room.outcome = {
        winner,
        reason: 'timeout',
        message: `${turn === 'w' ? 'White' : 'Black'} ran out of time — ${winner === 'w' ? 'White' : 'Black'} wins!`,
      };
      room.lastClockTickMs = null;
      room.drawOfferedBy = null;
      return true;
    }
    return false;
  }

  private record(r: Room) {
    return { ...r, chess: r.chess.history(), spectators: undefined };
  }

  // Commit each authoritative change before replying. Clocks need only the
  // last transition timestamp, so display ticks require no writes.
  save(code: string) {
    const room = this.rooms.get(code);
    if (room && this.storage) this.storage.write(code, JSON.stringify(this.record(room)));
  }

  serialize(): string {
    return JSON.stringify([...this.rooms.values()].map(r => this.record(r)));
  }

  private hydrate(record: ReturnType<RoomManager['record']>): Room {
    const chess = new Chess();
    for (const san of record.chess) chess.move(san);
    const room: Room = {...record, chess, spectators: new Set()};
    for (const seat of [room.players.w, room.players.b]) {
      if (!seat) continue;
      const legacy = seat as PlayerSeat & { token?: string };
      if (legacy.token) {
        seat.digest = seatDigest(legacy.token);
        delete legacy.token;
      }
      seat.connectedSocketIds = new Set();
    }
    return room;
  }

  restore(data: string) {
    const restored = new Map<string,Room>();
    for (const record of JSON.parse(data)) {
      const room = this.hydrate(record);
      restored.set(room.code, room);
    }
    this.rooms = restored;
    this.socketMembership.clear();
    for (const code of restored.keys()) this.save(code);
    this.cleanupExpiredRooms();
  }

  getRoomCount(): number {
    return this.rooms.size;
  }

  getRoomCodeForSocket(socketId: string): string | null {
    return this.socketMembership.get(socketId)?.roomCode ?? null;
  }

  getSeatForSocket(socketId: string): RoomSeat | null {
    return this.socketMembership.get(socketId)?.seat ?? null;
  }

  getSnapshot(roomCode: string, now = Date.now()): OnlineRoomSnapshot | null {
    const room = this.rooms.get(roomCode.toUpperCase());
    if (!room) return null;
    this.syncClocks(room, now);

    let history = this.historyCache.get(room.chess);
    if (!history) {
      history = buildMoveHistory(room.chess);
      this.historyCache.set(room.chess, history);
    }
    const clockEnabled = room.timeControl.initialSeconds > 0;
    const bothSeated = Boolean(room.players.w && room.players.b);
    const status: OnlineRoomSnapshot['status'] = room.outcome
      ? 'finished'
      : bothSeated
      ? 'playing'
      : 'waiting';

    return {
      roomCode: room.code,
      fen: room.chess.fen(),
      history,
      lastMove: history.length > 0 ? history[history.length - 1] : null,
      outcome: room.outcome,
      clocks: {
        w: Math.ceil(room.clockRemainingMs.w / 1000),
        b: Math.ceil(room.clockRemainingMs.b / 1000),
        active: clockEnabled && bothSeated && !room.outcome ? room.chess.turn() : null,
        enabled: clockEnabled,
      },
      players: {
        w: room.players.w
          ? { name: room.players.w.name, connected: room.players.w.connectedSocketIds.size > 0 }
          : null,
        b: room.players.b
          ? { name: room.players.b.name, connected: room.players.b.connectedSocketIds.size > 0 }
          : null,
      },
      spectatorCount: room.spectators.size,
      drawOfferedBy: room.drawOfferedBy,
      rematchRequestedBy: room.rematchRequestedBy,
      status,
      timeControl: room.timeControl,
      isPublic: room.isPublic,
    };
  }

  listPublicRooms(): PublicRoomSummary[] {
    const list: PublicRoomSummary[] = [];
    for (const room of this.rooms.values()) {
      if (!room.isPublic || room.outcome) continue;
      if (room.players.w && room.players.b) continue; // Only waiting rooms in lobby
      const hostSeat = room.players[room.hostColor] ?? room.players.w ?? room.players.b;
      if (!hostSeat?.connectedSocketIds.size) continue;
      list.push({
        roomCode: room.code,
        hostName: hostSeat.name,
        hostColor: room.players.w ? 'w' : 'b',
        timeControlLabel: room.timeControl.label,
        initialSeconds: room.timeControl.initialSeconds,
        incrementSeconds: room.timeControl.incrementSeconds,
        createdAt: room.createdAt,
        spectatorCount: room.spectators.size,
      });
    }
    return list.sort((a, b) => b.createdAt - a.createdAt).slice(0, 30);
  }

  createRoom(
    socketId: string,
    params: {
      name: string;
      side: SidePreference;
      timeControl: ClockConfig;
      isPublic: boolean;
    }
  ): JoinResult | ErrorResult {
    if (this.rooms.size >= this.maxRooms) {
      this.cleanupExpiredRooms();
      if (this.rooms.size >= this.maxRooms) {
        return {
          ok: false,
          code: 'SERVER_FULL',
          message: 'Server has reached maximum active rooms. Try again shortly.',
        };
      }
    }

    this.leaveCurrentRoom(socketId);
    const code = params.isPublic ? this.generateCode() : randomBytes(16).toString('hex').toUpperCase();
    const hostColor: Color =
      params.side === 'random' ? (this.rng() < 0.5 ? 'w' : 'b') : params.side === 'white' ? 'w' : 'b';
    const token = this.generateToken();
    const now = Date.now();
    const initSec = Math.max(0, Math.min(3600, params.timeControl.initialSeconds || 0));
    const incSec = Math.max(0, Math.min(60, params.timeControl.incrementSeconds || 0));

    const timeControl: ClockConfig = {
      label: params.timeControl.label || (initSec === 0 ? 'Untimed' : `${Math.round(initSec / 60)} + ${incSec}`),
      initialSeconds: initSec,
      incrementSeconds: incSec,
    };

    const room: Room = {
      code,
      chess: new Chess(),
      players: { w: null, b: null },
      hostColor,
      spectators: new Set(),
      timeControl,
      clockRemainingMs: { w: initSec * 1000, b: initSec * 1000 },
      lastClockTickMs: null,
      outcome: null,
      drawOfferedBy: null,
      rematchRequestedBy: null,
      isPublic: params.isPublic,
      createdAt: now,
      lastActivityAt: now,
    };

    room.players[hostColor] = {
      name: sanitizeName(params.name),
      digest: seatDigest(token),
      connectedSocketIds: new Set([socketId]),
    };

    this.rooms.set(code, room);
    this.socketMembership.set(socketId, { roomCode: code, seat: hostColor });

    return {
      ok: true,
      roomCode: code,
      seat: hostColor,
      playerToken: token,
      snapshot: this.getSnapshot(code, now)!,
    };
  }

  joinRoom(
    socketId: string,
    params: { roomCode: string; name: string; playerToken?: string }
  ): JoinResult | ErrorResult {
    const code = params.roomCode.trim().toUpperCase();
    let room = this.rooms.get(code);
    if (!room) {
      const saved = this.storage?.read(code);
      if (saved) {
        this.cleanupExpiredRooms();
        if (this.rooms.size >= this.maxRooms) {
          return { ok: false, code: 'SERVER_FULL', message: 'Server is busy. Please retry shortly.' };
        }
        room = this.hydrate(JSON.parse(saved));
        this.rooms.set(code, room);
      }
    }
    if (!room) {
      return { ok: false, code: 'ROOM_NOT_FOUND', message: `Room "${code}" was not found.` };
    }

    if (params.playerToken && !Object.values(room.players).some(s => s?.digest === seatDigest(params.playerToken!))) {
      return { ok: false, code: 'INVALID_SEAT', message: 'This device has no valid seat for this room.' };
    }
    this.leaveCurrentRoom(socketId);
    const now = Date.now();
    room.lastActivityAt = now;

    // 1. Reconnect existing seated player via token
    if (params.playerToken) {
      for (const side of ['w', 'b'] as Color[]) {
        const seat = room.players[side];
        if (seat && seat.digest === seatDigest(params.playerToken)) {
          seat.connectedSocketIds.add(socketId);
          this.socketMembership.set(socketId, { roomCode: code, seat: side });
          return {
            ok: true,
            roomCode: code,
            seat: side,
            playerToken: params.playerToken,
            snapshot: this.getSnapshot(code, now)!,
          };
        }
      }
    }

    // 2. Claim an open seat if available
    const openSide: Color | null = !room.players.w ? 'w' : !room.players.b ? 'b' : null;
    if (openSide && !room.outcome) {
      const token = this.generateToken();
      room.players[openSide] = {
        name: sanitizeName(params.name),
        digest: seatDigest(token),
        connectedSocketIds: new Set([socketId]),
      };
      this.socketMembership.set(socketId, { roomCode: code, seat: openSide });
      if (room.timeControl.initialSeconds > 0 && !room.outcome) {
        room.lastClockTickMs = now;
      }
      return {
        ok: true,
        roomCode: code,
        seat: openSide,
        playerToken: token,
        snapshot: this.getSnapshot(code, now)!,
      };
    }

    // 3. Otherwise join as Spectator (read-only)
    room.spectators.add(socketId);
    this.socketMembership.set(socketId, { roomCode: code, seat: 'spectator' });
    return {
      ok: true,
      roomCode: code,
      seat: 'spectator',
      playerToken: null,
      snapshot: this.getSnapshot(code, now)!,
    };
  }

  applyMove(
    socketId: string,
    move: { from: Square; to: Square; promotion?: PieceSymbol }
  ): MoveResult | InvalidMoveResult {
    const member = this.socketMembership.get(socketId);
    if (!member) return { ok: false, reason: 'Not in a room' };
    if (member.seat === 'spectator') return { ok: false, reason: 'Spectators cannot make moves' };

    const room = this.rooms.get(member.roomCode);
    if (!room) return { ok: false, reason: 'Room no longer exists' };

    const now = Date.now();
    const timedOut = this.syncClocks(room, now);
    if (timedOut || room.outcome) {
      return { ok: false, reason: 'Game is already over' };
    }
    if (!room.players.w || !room.players.b) {
      return { ok: false, reason: 'Waiting for opponent to join' };
    }
    if (room.chess.turn() !== member.seat) {
      return { ok: false, reason: 'It is not your turn' };
    }

    try {
      const moved = room.chess.move({
        from: move.from,
        to: move.to,
        promotion: move.promotion ?? 'q',
      });
      if (!moved) {
        return { ok: false, reason: 'Illegal move' };
      }
    } catch {
      return { ok: false, reason: 'Illegal move' };
    }

    this.historyCache.delete(room.chess);
    // Add increment after legal move
    if (room.timeControl.initialSeconds > 0 && room.timeControl.incrementSeconds > 0) {
      room.clockRemainingMs[member.seat] += room.timeControl.incrementSeconds * 1000;
    }

    room.drawOfferedBy = null;
    room.lastActivityAt = now;
    room.outcome = deriveOutcome(room.chess);
    if (room.outcome) {
      room.lastClockTickMs = null;
    } else if (room.timeControl.initialSeconds > 0) {
      room.lastClockTickMs = now;
    }

    return { ok: true, snapshot: this.getSnapshot(room.code, now)! };
  }

  resign(socketId: string): OnlineRoomSnapshot | null {
    const member = this.socketMembership.get(socketId);
    if (!member || member.seat === 'spectator') return null;
    const room = this.rooms.get(member.roomCode);
    if (!room || room.outcome) return null;

    const winner: Color = member.seat === 'w' ? 'b' : 'w';
    room.outcome = {
      winner,
      reason: 'resignation',
      message: `${member.seat === 'w' ? 'White' : 'Black'} resigned — ${winner === 'w' ? 'White' : 'Black'} wins!`,
    };
    room.lastClockTickMs = null;
    room.drawOfferedBy = null;
    room.lastActivityAt = Date.now();
    return this.getSnapshot(room.code);
  }

  offerDraw(socketId: string): OnlineRoomSnapshot | null {
    const member = this.socketMembership.get(socketId);
    if (!member || member.seat === 'spectator') return null;
    const room = this.rooms.get(member.roomCode);
    if (!room || room.outcome || !room.players.w || !room.players.b) return null;
    room.drawOfferedBy = member.seat;
    room.lastActivityAt = Date.now();
    return this.getSnapshot(room.code);
  }

  acceptDraw(socketId: string): OnlineRoomSnapshot | null {
    const member = this.socketMembership.get(socketId);
    if (!member || member.seat === 'spectator') return null;
    const room = this.rooms.get(member.roomCode);
    if (!room || room.outcome || !room.drawOfferedBy || room.drawOfferedBy === member.seat) {
      return null;
    }
    room.outcome = { winner: 'draw', reason: 'agreement', message: 'Draw by mutual agreement' };
    room.drawOfferedBy = null;
    room.lastClockTickMs = null;
    room.lastActivityAt = Date.now();
    return this.getSnapshot(room.code);
  }

  declineDraw(socketId: string): OnlineRoomSnapshot | null {
    const member = this.socketMembership.get(socketId);
    if (!member || member.seat === 'spectator') return null;
    const room = this.rooms.get(member.roomCode);
    if (!room || !room.drawOfferedBy) return null;
    room.drawOfferedBy = null;
    room.lastActivityAt = Date.now();
    return this.getSnapshot(room.code);
  }

  requestRematch(socketId: string): {
    roomCode: string;
    snapshot: OnlineRoomSnapshot;
    seatsSwapped: boolean;
  } | null {
    const member = this.socketMembership.get(socketId);
    if (!member || member.seat === 'spectator') return null;
    const room = this.rooms.get(member.roomCode);
    if (!room || !room.outcome || !room.players.w || !room.players.b) return null;

    const now = Date.now();
    room.lastActivityAt = now;

    if (room.rematchRequestedBy && room.rematchRequestedBy !== member.seat) {
      // Swap White and Black seats cleanly!
      const oldW = room.players.w;
      const oldB = room.players.b;
      room.players.w = oldB;
      room.players.b = oldW;

      for (const sid of oldB.connectedSocketIds) {
        this.socketMembership.set(sid, { roomCode: room.code, seat: 'w' });
      }
      for (const sid of oldW.connectedSocketIds) {
        this.socketMembership.set(sid, { roomCode: room.code, seat: 'b' });
      }

      (room.previousGames ??= []).push({
        at: now, mode: 'online', result: room.outcome.message, moves: room.chess.history()
      });
      room.chess.reset();
      this.historyCache.delete(room.chess);
      room.outcome = null;
      room.drawOfferedBy = null;
      room.rematchRequestedBy = null;
      room.clockRemainingMs = {
        w: room.timeControl.initialSeconds * 1000,
        b: room.timeControl.initialSeconds * 1000,
      };
      room.lastClockTickMs = room.timeControl.initialSeconds > 0 ? now : null;

      return { roomCode: room.code, snapshot: this.getSnapshot(room.code, now)!, seatsSwapped: true };
    }

    room.rematchRequestedBy = member.seat;
    return { roomCode: room.code, snapshot: this.getSnapshot(room.code, now)!, seatsSwapped: false };
  }

  previousGames(roomCode: string) {
    return this.rooms.get(roomCode)?.previousGames;
  }

  getRoomSockets(roomCode: string): string[] {
    const room = this.rooms.get(roomCode.toUpperCase());
    if (!room) return [];
    const ids = new Set<string>(room.spectators);
    for (const side of ['w', 'b'] as Color[]) {
      const seat = room.players[side];
      if (seat) {
        for (const sid of seat.connectedSocketIds) ids.add(sid);
      }
    }
    return Array.from(ids);
  }

  getSocketSeatToken(socketId: string): { seat: RoomSeat; token: string | null } | null {
    const member = this.socketMembership.get(socketId);
    if (!member) return null;
    if (member.seat === 'spectator') return { seat: 'spectator', token: null };
    const room = this.rooms.get(member.roomCode);
    const seat = room?.players[member.seat];
    return seat ? { seat: member.seat, token: null } : null;
  }

  leaveCurrentRoom(socketId: string): { roomCode: string; snapshot: OnlineRoomSnapshot } | null {
    const member = this.socketMembership.get(socketId);
    if (!member) return null;
    this.socketMembership.delete(socketId);

    const room = this.rooms.get(member.roomCode);
    if (!room) return null;

    if (member.seat === 'spectator') {
      room.spectators.delete(socketId);
    } else {
      room.players[member.seat]?.connectedSocketIds.delete(socketId);
    }

    room.lastActivityAt = Date.now();
    return { roomCode: room.code, snapshot: this.getSnapshot(room.code)! };
  }

  /**
   * Advances active clocks across all rooms and returns snapshots for rooms whose
   * displayed integer clock or timeout outcome changed.
   */
  tickClocks(now = Date.now()): OnlineRoomSnapshot[] {
    const changed: OnlineRoomSnapshot[] = [];
    for (const room of this.rooms.values()) {
      if (!room.timeControl.initialSeconds || room.outcome) continue;
      if (!room.players.w || !room.players.b) continue;
      const beforeW = Math.ceil(room.clockRemainingMs.w / 1000);
      const beforeB = Math.ceil(room.clockRemainingMs.b / 1000);
      const timedOut = this.syncClocks(room, now);
      const afterW = Math.ceil(room.clockRemainingMs.w / 1000);
      const afterB = Math.ceil(room.clockRemainingMs.b / 1000);
      if (timedOut || beforeW !== afterW || beforeB !== afterB) {
        changed.push(this.getSnapshot(room.code, now)!);
      }
    }
    return changed;
  }

  cleanupExpiredRooms(now = Date.now()): number {
    let removed = 0;
    for (const [code, room] of this.rooms.entries()) {
      const anyConnected =
        room.spectators.size > 0 ||
        Boolean(room.players.w?.connectedSocketIds.size) ||
        Boolean(room.players.b?.connectedSocketIds.size);
      const age = now - room.lastActivityAt;
      if (!anyConnected && age > this.roomTtlMs) {
        this.rooms.delete(code);
        removed++;
      } else if (room.outcome && !anyConnected && age > 10 * 60 * 1000) {
        this.rooms.delete(code);
        removed++;
      }
    }
    return removed;
  }
}
