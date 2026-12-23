import { DatabaseSync } from 'node:sqlite';
import { existsSync, mkdirSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { RoomManager, type RoomManagerOptions } from './roomManager.js';

export function openRooms(database: string, options: RoomManagerOptions, legacy?: string) {
  mkdirSync(dirname(resolve(database)), {recursive: true});
  const db = new DatabaseSync(database);
  db.exec(`
    PRAGMA busy_timeout=3000;
    PRAGMA synchronous=FULL;
    CREATE TABLE IF NOT EXISTS rooms(code TEXT PRIMARY KEY, data TEXT NOT NULL);
  `);
  const find = db.prepare('SELECT data FROM rooms WHERE code=?');
  const upsert = db.prepare('INSERT INTO rooms VALUES (?,?) ON CONFLICT(code) DO UPDATE SET data=excluded.data');
  const manager = new RoomManager({...options, storage: {
    read(code) { return (find.get(code)?.data as string | undefined) ?? null; },
    write(code, data) { upsert.run(code, data); },
  }});
  // Cold rooms are loaded by code on demand. Absolute lastClockTickMs
  // accounts for downtime before the first response, including flag falls.
  if (legacy && existsSync(legacy) && !db.prepare('SELECT 1 FROM rooms LIMIT 1').get()) {
    db.exec('BEGIN IMMEDIATE');
    try {
      manager.restore(readFileSync(legacy, 'utf8'));
      db.exec('COMMIT');
    } catch (error) {
      db.exec('ROLLBACK');
      db.close();
      throw error;
    }
  }
  return {manager, close: () => db.close()};
}
