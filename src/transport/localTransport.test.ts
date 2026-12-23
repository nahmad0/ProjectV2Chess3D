import { describe, expect, it } from 'vitest';
import type { TransportEvent } from '../types/transport';
import { LocalTransport } from './localTransport';

describe('LocalTransport', () => {
  it('applies legal moves, tags gambit triggers, and rejects illegal moves', () => {
    const transport = new LocalTransport();
    const events: TransportEvent[] = [];
    const unsub = transport.subscribe((e) => events.push(e));

    transport.send({ type: 'move', from: 'd2', to: 'd4' });
    transport.send({ type: 'move', from: 'd7', to: 'd5' });
    transport.send({ type: 'move', from: 'c2', to: 'c4' });

    const lastState = [...events].reverse().find((e) => e.type === 'state');
    expect(lastState?.type).toBe('state');
    if (lastState?.type === 'state') {
      expect(lastState.history.length).toBe(3);
      expect(lastState.lastMove?.gambitTrigger?.gambitId).toBe('queens-gambit');
    }

    // Attempt illegal move
    transport.send({ type: 'move', from: 'e2', to: 'e5' });
    expect(events.some((e) => e.type === 'invalidMove')).toBe(true);

    // Undo and reset
    transport.send({ type: 'undo' });
    expect(transport.getSanHistory()).toEqual(['d4', 'd5']);

    transport.send({ type: 'resign', side: 'w' });
    const resignedState = [...events].reverse().find((e) => e.type === 'state');
    if (resignedState?.type === 'state') {
      expect(resignedState.outcome?.winner).toBe('b');
      expect(resignedState.outcome?.reason).toBe('resignation');
    }

    transport.send({ type: 'reset' });
    expect(transport.getSanHistory()).toEqual([]);

    unsub();
    transport.dispose();
  });
});
