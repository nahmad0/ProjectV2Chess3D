import { describe, expect, it } from 'vitest';
import { GAMBIT_CATALOG } from '../gambits/gambitCatalog';
import { voiceEngine } from './voiceEngine';

describe('voiceEngine & gambit scripts', () => {
  it('defines non-empty announcer voice scripts for all catalog gambits', () => {
    for (const gambit of GAMBIT_CATALOG) {
      expect(gambit.voiceLine.trim().length).toBeGreaterThan(8);
      expect(gambit.acceptedVoiceLine.trim().length).toBeGreaterThan(6);
    }
  });

  it('gracefully handles environments without Web Speech API (SSR/Node)', () => {
    voiceEngine.setOptions({ enabled: true, volume: 0.9, voiceURI: '' });
    expect(voiceEngine.listVoices()).toEqual([]);
    expect(voiceEngine.speak('Test line')).toBe(false);
    expect(voiceEngine.announceGambit(GAMBIT_CATALOG[0], false)).toBe(false);
    expect(() => voiceEngine.stop()).not.toThrow();
  });

  it('respects mute toggle', () => {
    voiceEngine.setOptions({ enabled: false, volume: 0.9, voiceURI: '' });
    expect(voiceEngine.testVoice()).toBe(false);
  });
});

