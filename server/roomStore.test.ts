import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { openRooms } from './roomStore';
import { RoomManager } from './roomManager';

const opts = {name: 'Lia', side: 'white', isPublic: false,
  timeControl: {initialSeconds: 300, incrementSeconds: 2, label:'5 + 2'}} as const;
let temp = '';
let close: (() => void) | undefined;

function start(legacy?: string) {
  if (!temp) temp = mkdtempSync(join(tmpdir(),'gambit-test-'));
  const db = openRooms(join(temp,'rooms.sqlite'), {}, legacy);
  close = db.close;
  return db.manager;
}

afterEach(() => {
  vi.useRealTimers();
  close?.();
  if (temp) rmSync(temp, {recursive:true, force:true});
  temp = '';
  close = undefined;
});

describe('SQLite room recovery', () => {
  it('restores both seats and moves, charging time through downtime without resurrecting sockets', () => {
    vi.useFakeTimers();
    vi.setSystemTime(100000);
    const first = start();
    const a = first.createRoom('a', opts);
    if (!a.ok) throw Error();
    const roomCode = a.roomCode;
    const b = first.joinRoom('b',{name:'Rae',roomCode});
    if (!b.ok) throw Error();
    vi.setSystemTime(110000);
    expect(first.applyMove('a',{from:'e2',to:'e4'}).ok).toBe(true);
    first.offerDraw('a');
    first.save(roomCode);
    expect(first.serialize()).not.toContain(a.playerToken);
    close?.();
    vi.setSystemTime(130000);
    const restored = start();
    expect(restored.joinRoom('fraud',{roomCode,name:'Lia',playerToken:'wrong'}).ok).toBe(false);
    const spectator = restored.joinRoom('visitor',{roomCode,name:'Lia'});
    expect(spectator.ok && spectator.seat).toBe('spectator');
    const joined = restored.joinRoom('a2',{roomCode,name:'Guest',playerToken:a.playerToken!});
    if (!joined.ok) throw Error();
    expect(joined.seat).toBe('w');
    expect(joined.snapshot.players.b?.connected).toBe(false);
    expect(joined.snapshot.history[0].san).toBe('e4');
    expect(joined.snapshot.drawOfferedBy).toBe('w');
    expect(joined.snapshot.clocks).toMatchObject({w:292,b:280,active:'b'});
    vi.setSystemTime(415000);
    expect(restored.getSnapshot(roomCode)?.outcome?.reason).toBe('timeout');
  });

  it('keeps rematch moves and swapped seats through restart', () => {
    const room = start();
    const a = room.createRoom('a', opts);
    if (!a.ok) throw Error();
    const roomCode = a.roomCode;
    room.joinRoom('b', {roomCode, name:'Bob'});
    room.applyMove('a', {from:'d2',to:'d4'});
    room.resign('b');
    room.requestRematch('a');
    room.requestRematch('b');
    room.save(roomCode);
    close?.();
    const restored = start();
    const resumed = restored.joinRoom('a2', {roomCode, name:'Lia', playerToken:a.playerToken!});
    if (!resumed.ok) throw Error();
    expect(resumed.seat).toBe('b');
    expect(resumed.snapshot.history).toHaveLength(0);
    expect(restored.previousGames(roomCode)?.[0].moves).toEqual(['d4']);
  });

  it('migrates legacy bearer tokens once without saving them in the database', () => {
    temp = mkdtempSync(join(tmpdir(),'gambit-test-'));
    const old = new RoomManager();
    const a = old.createRoom('a', opts);
    if (!a.ok) throw Error();
    const data = JSON.parse(old.serialize());
    data[0].players.w.token = 'old-token';
    delete data[0].players.w.digest;
    const path = join(temp,'rooms.json');
    writeFileSync(path,JSON.stringify(data));
    const migrated = start(path);
    expect(migrated.serialize()).not.toContain('old-token');
    const result = migrated.joinRoom('new',{roomCode:a.roomCode,name:'Lia',playerToken:'old-token'});
    expect(result.ok && result.seat).toBe('w');
  });
});
