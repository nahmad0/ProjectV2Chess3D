import { describe, expect, it } from 'vitest';
import { RoomManager } from './roomManager';

describe('RoomManager (authoritative multiplayer server)', () => {
  it('creates rooms, seats second player, and turns third visitor into spectator', () => {
    const rm = new RoomManager({ rng: () => 0.1 });
    const created = rm.createRoom('s1', {
      name: 'Alice',
      side: 'white',
      timeControl: { label: '5 + 0', initialSeconds: 300, incrementSeconds: 0 },
      isPublic: true,
    });
    expect(created.ok).toBe(true);
    if (!created.ok) return;

    expect(created.seat).toBe('w');
    expect(rm.listPublicRooms().length).toBe(1);

    const joined = rm.joinRoom('s2', { roomCode: created.roomCode, name: 'Bob' });
    expect(joined.ok).toBe(true);
    if (!joined.ok) return;
    expect(joined.seat).toBe('b');
    expect(rm.listPublicRooms().length).toBe(0); // full rooms disappear from open lobby

    const spectator = rm.joinRoom('s3', { roomCode: created.roomCode, name: 'Carol' });
    expect(spectator.ok).toBe(true);
    if (!spectator.ok) return;
    expect(spectator.seat).toBe('spectator');
    expect(spectator.snapshot.spectatorCount).toBe(1);
  });

  it('validates turns, move legality, spectators, and tags gambits', () => {
    const rm = new RoomManager();
    const created = rm.createRoom('s1', {
      name: 'White',
      side: 'white',
      timeControl: { label: 'Untimed', initialSeconds: 0, incrementSeconds: 0 },
      isPublic: false,
    });
    if (!created.ok) throw new Error('create failed');
    rm.joinRoom('s2', { roomCode: created.roomCode, name: 'Black' });
    rm.joinRoom('s3', { roomCode: created.roomCode, name: 'Spec' });

    // Out-of-turn & spectator rejected
    expect(rm.applyMove('s2', { from: 'e7', to: 'e5' }).ok).toBe(false);
    expect(rm.applyMove('s3', { from: 'e2', to: 'e4' }).ok).toBe(false);

    // Legal Queen's Gambit sequence
    expect(rm.applyMove('s1', { from: 'd2', to: 'd4' }).ok).toBe(true);
    expect(rm.applyMove('s2', { from: 'd7', to: 'd5' }).ok).toBe(true);
    const qg = rm.applyMove('s1', { from: 'c2', to: 'c4' });
    expect(qg.ok).toBe(true);
    if (qg.ok) {
      expect(qg.snapshot.lastMove?.gambitTrigger?.gambitId).toBe('queens-gambit');
    }

    // Illegal move rejected
    expect(rm.applyMove('s2', { from: 'd5', to: 'd2' }).ok).toBe(false);
  });

  it('supports reconnect tokens, draw offers, resign, and rematch seat swap', () => {
    const rm = new RoomManager();
    const created = rm.createRoom('s1', {
      name: 'Alice',
      side: 'white',
      timeControl: { label: '3 + 2', initialSeconds: 180, incrementSeconds: 2 },
      isPublic: true,
    });
    if (!created.ok) throw new Error('create failed');
    const joined = rm.joinRoom('s2', { roomCode: created.roomCode, name: 'Bob' });
    if (!joined.ok) throw new Error('join failed');

    // Disconnect Alice and reconnect with her token
    rm.leaveCurrentRoom('s1');
    const reconnected = rm.joinRoom('s1-new', {
      roomCode: created.roomCode,
      name: 'Alice',
      playerToken: created.playerToken ?? undefined,
    });
    expect(reconnected.ok).toBe(true);
    if (reconnected.ok) {
      expect(reconnected.seat).toBe('w');
    }

    // Draw offer & accept
    const offered = rm.offerDraw('s1-new');
    expect(offered?.drawOfferedBy).toBe('w');
    const accepted = rm.acceptDraw('s2');
    expect(accepted?.outcome?.winner).toBe('draw');

    // Rematch swaps seats
    const r1 = rm.requestRematch('s1-new');
    expect(r1?.seatsSwapped).toBe(false);
    const r2 = rm.requestRematch('s2');
    expect(r2?.seatsSwapped).toBe(true);
    expect(rm.getSeatForSocket('s1-new')).toBe('b');
    expect(rm.getSeatForSocket('s2')).toBe('w');
  });
});
it('restores moves and both seats without reviving stale sockets',()=>{
 const rm=new RoomManager()
 const a=rm.createRoom('a',{name:'Alice',side:'white',timeControl:{label:'Free',initialSeconds:0,incrementSeconds:0},isPublic:false})
 if(!a.ok)throw Error()
 const b=rm.joinRoom('b',{name:'Bob',roomCode:a.roomCode})
 if(!b.ok)throw Error()
 rm.applyMove('a',{from:'e2',to:'e4'})
 const reboot=new RoomManager()
 reboot.restore(rm.serialize())
 expect(reboot.getRoomSockets(a.roomCode)).toHaveLength(0)
 for(const user of [a,b]){
  const result=reboot.joinRoom('new'+user.seat,{roomCode:a.roomCode,name:'Returning',playerToken:user.playerToken??undefined})
  if(!result.ok)throw Error()
  expect(result.seat).toBe(user.seat)
  expect(result.snapshot.history[0].san).toBe('e4')
 }
 expect(reboot.applyMove('newb',{from:'e7',to:'e5'}).ok).toBe(true)
})
