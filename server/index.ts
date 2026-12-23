import { createServer } from 'node:http';
import { randomUUID } from 'node:crypto';
import { existsSync } from 'node:fs';

import { resolve } from 'node:path';
import { WebSocket, WebSocketServer } from 'ws';
import type { ClientMessage, ServerMessage } from '../src/types/protocol.js';
import { openRooms } from './roomStore.js';
import { createStaticHandler } from './staticServer.js';

const PORT = parseInt(process.env.PORT ?? '8080', 10);
const ROOM_TTL_MINUTES = parseInt(process.env.ROOM_TTL_MINUTES ?? '10080', 10);
const MAX_ROOMS = parseInt(process.env.MAX_ROOMS ?? '500', 10);
const DIST_DIR = process.env.DIST_DIR ?? resolve(process.cwd(), 'dist');

const startTime = Date.now();
const legacy = process.env.ROOM_FILE ?? '.data/rooms.json';
const database = process.env.ROOM_DB || (process.env.ROOM_FILE ? legacy + '.sqlite' : '.data/rooms.sqlite');
const {manager: roomManager, close: closeStore} = openRooms(database, {
  maxRooms: MAX_ROOMS,
  roomTtlMs: ROOM_TTL_MINUTES * 60 * 1000,
}, process.env.ROOM_DB && !process.env.ROOM_FILE ? undefined : legacy);

interface TrackedSocket {
  id: string;
  ws: WebSocket;
  isAlive: boolean;
  windowStart: number;
  msgCount: number;
}

const sockets = new Map<string, TrackedSocket>();

function sendTo(ws: WebSocket, msg: ServerMessage): void {
  if (ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(msg));
  }
}

function broadcastRoom(roomCode: string, msg: ServerMessage): void {
  for (const sid of roomManager.getRoomSockets(roomCode)) {
    const entry = sockets.get(sid);
    if (entry) sendTo(entry.ws, msg);
  }
}

function broadcastLobbyRooms(): void {
  const rooms = roomManager.listPublicRooms();
  const payload: ServerMessage = { type: 'roomsList', rooms };
  for (const entry of sockets.values()) {
    // Only send lobby updates to sockets not currently playing
    if (!roomManager.getRoomCodeForSocket(entry.id)) {
      sendTo(entry.ws, payload);
    }
  }
}

const staticHandler = createStaticHandler(DIST_DIR);

const httpServer = createServer((req, res) => {
  const raw = req.url ?? '/';
  const pathname = raw.split('?')[0];
  if (pathname === '/' || pathname === '/chess') {
    res.writeHead(302, {Location: '/chess/' + raw.slice(pathname.length)});
    res.end();
    return;
  }
  if (pathname.startsWith('/chess/')) req.url = raw.slice('/chess'.length);
  const path = (req.url ?? '/').split('?')[0];
  if (path === '/favicon.ico') {
    res.writeHead(204);
    res.end();
    return;
  }
  res.setHeader('Referrer-Policy','no-referrer');

  if (path === '/healthz') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(
      JSON.stringify({
        status: 'ok',
        uptimeSec: Math.floor((Date.now() - startTime) / 1000),
      })
    );
    return;
  }

  if (path === '/readyz') {
    const ready = existsSync(resolve(DIST_DIR, 'index.html'));
    res.writeHead(ready ? 200 : 503, { 'Content-Type': 'application/json' });
    res.end(
      JSON.stringify({
        status: ready ? 'ready' : 'frontend missing',
        rooms: roomManager.getRoomCount(),
        connections: sockets.size,
      })
    );
    return;
  }

  staticHandler(req, res);
});

const wss = new WebSocketServer({
  server: httpServer,
  verifyClient: ({req}: {req: import('node:http').IncomingMessage}) => {
    const path = req.url?.split('?')[0];
    if (path !== '/ws' && path !== '/chess/ws') return false;
    const allowed = process.env.ALLOWED_ORIGIN;
    return !allowed || req.headers.origin === allowed;
  },
  maxPayload: 4096,
});

wss.on('connection', (ws) => {
  const id = randomUUID();
  const tracked: TrackedSocket = {
    id,
    ws,
    isAlive: true,
    windowStart: Date.now(),
    msgCount: 0,
  };
  sockets.set(id, tracked);

  ws.on('pong', () => {
    tracked.isAlive = true;
  });

  ws.on('message', (raw) => {
    // Simple per-socket rate limit: 25 messages / second
    const now = Date.now();
    if (now - tracked.windowStart > 1000) {
      tracked.windowStart = now;
      tracked.msgCount = 0;
    }
    tracked.msgCount++;
    if (tracked.msgCount > 25) {
      sendTo(ws, { type: 'error', code: 'RATE_LIMIT', message: 'Slow down — too many messages.' });
      return;
    }

    let msg: ClientMessage;
    try {
      msg = JSON.parse(raw.toString()) as ClientMessage;
    } catch {
      sendTo(ws, { type: 'error', code: 'BAD_JSON', message: 'Malformed JSON message.' });
      return;
    }

    if (!msg || typeof msg !== 'object') return;
    const previous = roomManager.getRoomCodeForSocket(id);
    if ((msg.type === 'joinRoom' && (typeof msg.roomCode !== 'string' ||
        !/^[A-Za-z0-9]{4,32}$/.test(msg.roomCode) ||
        (msg.playerToken != null && typeof msg.playerToken !== 'string'))) ||
        ((msg.type === 'createRoom' || msg.type === 'joinRoom') && typeof msg.name !== 'string') ||
        (msg.type === 'createRoom' && (!Number.isInteger(msg.timeControl?.initialSeconds) ||
          !Number.isInteger(msg.timeControl?.incrementSeconds) || typeof msg.timeControl?.label !== 'string')) ||
        (msg.type === 'move' && (typeof msg.from !== 'string' || typeof msg.to !== 'string' ||
          (msg.promotion != null && !['q','r','b','n'].includes(msg.promotion))))) {
      sendTo(ws, { type: 'error', code: 'INVALID_INPUT', message: 'Invalid game parameters.' });
      return;
    }
    switch (msg.type) {
      case 'ping':
        sendTo(ws, { type: 'pong', ts: Date.now() });
        break;

      case 'listRooms':
        sendTo(ws, { type: 'roomsList', rooms: roomManager.listPublicRooms() });
        break;

      case 'createRoom': {
        const res = roomManager.createRoom(id, {
          name: msg.name ?? 'Guest',
          side: msg.side ?? 'random',
          timeControl: msg.timeControl ?? { label: 'Untimed', initialSeconds: 0, incrementSeconds: 0 },
          isPublic: Boolean(msg.isPublic),
        });
        if (!res.ok) {
          sendTo(ws, { type: 'error', code: res.code, message: res.message });
          return;
        }
        roomManager.save(res.roomCode);
        if (previous && previous !== res.roomCode) {
          const snapshot = roomManager.getSnapshot(previous);
          if (snapshot) broadcastRoom(previous, { type: 'state', snapshot });
        }
        sendTo(ws, {
          type: 'roomJoined',
          roomCode: res.roomCode,
          seat: res.seat,
          playerToken: res.playerToken,
          previousGames: res.seat === 'spectator' ? undefined : roomManager.previousGames(res.roomCode),
          snapshot: res.snapshot,
        });
        broadcastLobbyRooms();
        break;
      }

      case 'joinRoom': {
        const res = roomManager.joinRoom(id, {
          roomCode: msg.roomCode ?? '',
          name: msg.name ?? 'Guest',
          playerToken: msg.playerToken,
        });
        if (!res.ok) {
          sendTo(ws, { type: 'error', code: res.code, message: res.message });
          return;
        }
        roomManager.save(res.roomCode);
        if (previous && previous !== res.roomCode) {
          const snapshot = roomManager.getSnapshot(previous);
          if (snapshot) broadcastRoom(previous, { type: 'state', snapshot });
        }
        sendTo(ws, {
          type: 'roomJoined',
          roomCode: res.roomCode,
          seat: res.seat,
          playerToken: res.playerToken,
          previousGames: res.seat === 'spectator' ? undefined : roomManager.previousGames(res.roomCode),
          snapshot: res.snapshot,
        });
        broadcastRoom(res.roomCode, { type: 'state', snapshot: res.snapshot });
        broadcastLobbyRooms();
        break;
      }

      case 'leaveRoom': {
        const left = roomManager.leaveCurrentRoom(id);
        sendTo(ws, { type: 'leftRoom' });
        if (left) {
          broadcastRoom(left.roomCode, { type: 'state', snapshot: left.snapshot });
          broadcastLobbyRooms();
        }
        break;
      }

      case 'move': {
        const roomCode = roomManager.getRoomCodeForSocket(id);
        if (!roomCode) return;
        const res = roomManager.applyMove(id, {
          from: msg.from,
          to: msg.to,
          promotion: msg.promotion,
        });
        if (!res.ok) {
          // A flag may fall between integer clock ticks and this move.
          if (res.reason === 'Game is already over') {
            const snapshot = roomManager.getSnapshot(roomCode);
            if (snapshot) {
              roomManager.save(roomCode);
              broadcastRoom(roomCode, { type: 'state', snapshot });
            }
          }
          sendTo(ws, { type: 'invalidMove', from: msg.from, to: msg.to, reason: res.reason });
          return;
        }
        roomManager.save(roomCode);
        broadcastRoom(roomCode, { type: 'state', snapshot: res.snapshot });
        break;
      }

      case 'resign':
      case 'offerDraw':
      case 'acceptDraw':
      case 'declineDraw': {
        if (!previous) return;
        const current = roomManager.getSnapshot(previous);
        const snapshot = current?.outcome ? current : roomManager[msg.type](id);
        if (snapshot) {
          roomManager.save(previous);
          broadcastRoom(previous, { type: 'state', snapshot });
        }
        break;
      }

      case 'rematch': {
        const res = roomManager.requestRematch(id);
        if (!res) return;
        roomManager.save(res.roomCode);
        if (res.seatsSwapped) {
          // Notify each seated player of their updated seat after swap
          for (const sid of roomManager.getRoomSockets(res.roomCode)) {
            const entry = sockets.get(sid);
            const info = roomManager.getSocketSeatToken(sid);
            if (entry && info) {
              sendTo(entry.ws, {
                type: 'roomJoined',
                roomCode: res.roomCode,
                seat: info.seat,
                playerToken: info.token,
                previousGames: info.seat === 'spectator' ? undefined : roomManager.previousGames(res.roomCode),
                snapshot: res.snapshot,
              });
            }
          }
        } else {
          broadcastRoom(res.roomCode, { type: 'state', snapshot: res.snapshot });
        }
        break;
      }
    }

  });

  ws.on('close', () => {
    sockets.delete(id);
    const left = roomManager.leaveCurrentRoom(id);
    if (left) {
      broadcastRoom(left.roomCode, { type: 'state', snapshot: left.snapshot });
      broadcastLobbyRooms();
    }
  });
});

// Heartbeat every 30s to clean up dead connections behind K8s Ingress / NAT
const heartbeatTimer = setInterval(() => {
  for (const entry of sockets.values()) {
    if (!entry.isAlive) {
      entry.ws.terminate();
      sockets.delete(entry.id);
      // The close handler releases membership and broadcasts presence.
      continue;
    }
    entry.isAlive = false;
    entry.ws.ping();
  }
}, 30_000);

// Authoritative clock tick (1s)
const clockTimer = setInterval(() => {
  const updates = roomManager.tickClocks();
  for (const snapshot of updates) {
    if (snapshot.outcome) roomManager.save(snapshot.roomCode);
    broadcastRoom(snapshot.roomCode, { type: 'state', snapshot });
  }
}, 1000);

// Stale room garbage collection (every 5 minutes)
const gcTimer = setInterval(() => {
  const removed = roomManager.cleanupExpiredRooms();

  if (removed > 0) broadcastLobbyRooms();
}, 5 * 60_000);

httpServer.listen(PORT, '0.0.0.0', () => {
  console.log(`[GambitChess] Server listening on http://0.0.0.0:${PORT} (WS: /chess/ws, health: /healthz)`);
});

function shutdown(signal: string): void {
  console.log(`[GambitChess] Received ${signal}, shutting down gracefully...`);

  clearInterval(heartbeatTimer);
  clearInterval(clockTimer);
  clearInterval(gcTimer);
  for (const entry of sockets.values()) {
    entry.ws.close(1001, 'Server restarting');
  }
  wss.close(() => {
    httpServer.close(() => {
      closeStore();
      process.exit(0);
    });
  });
  setTimeout(() => process.exit(1), 10_000).unref();
}

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));
