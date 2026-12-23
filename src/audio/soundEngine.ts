import {sample,silence} from './clips'
import type { GambitCategory } from '../types/chess';

/**
 * Local impact recordings with Web Audio transients and gambit stings.
 */
class SoundEngine {
  private ctx: AudioContext | null = null;
  stone=false;
  metal=false;
  private enabled = true;
  private volume = 0.72;
  private duckFactor = 1;

  setOptions(enabled: boolean, volume: number): void {
    this.enabled = enabled;
    if(!enabled||!volume){silence('wood');silence('accent');silence('impact')}
    if((!enabled||!volume)&&this.ctx){void this.ctx.close();this.ctx=null}
    this.volume = Math.max(0, Math.min(1, volume));
  }

  /**
   * Ducks SFX volume smoothly when the gambit voice-over announcer is speaking.
   */
  setDucking(active: boolean): void {
    this.duckFactor = active ? 0.45 : 1;
  }

  private get effectiveVolume(): number {
    return this.enabled? this.volume * this.duckFactor:0;
  }

  private getContext(): AudioContext | null {
    if (!this.enabled || this.volume <= 0.001) return null;
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private tone(
    freq: number,
    endFreq: number,
    duration: number,
    type: OscillatorType,
    gainPeak: number,
    delay = 0
  ): void {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== freq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainPeak * this.effectiveVolume, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  private noise(duration: number, filterFreq: number, filterType: BiquadFilterType, gainPeak: number, delay = 0): void {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const bufferSize = Math.floor(ctx.sampleRate * duration);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    const source = ctx.createBufferSource();
    source.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.setValueAtTime(filterFreq, now);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(gainPeak * this.effectiveVolume, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    source.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    source.start(now);
    source.stop(now + duration + 0.02);
  }

  // ===== Base Chess.com-style sounds =====

  playMove(): void {
    if(sample('wood',this.metal?'impactMetal_medium_000':this.stone?'impactGlass_light_000':'impactWood_light_000',this.effectiveVolume*.75,.88+Math.random()*.07))return
    if(this.stone){
      this.noise(.027,3700,'highpass',.13)
      this.tone(1620,1530,.16,'sine',.14)
      this.tone(2620,2510,.076,'sine',.07)
      return
    }
    this.tone(240, 120, 0.075, 'triangle', 0.24);
    this.noise(0.035, 1100, 'bandpass', 0.14);
  }

  playCapture(): void {
    if(sample('wood',this.stone?'impactPlate_medium_000':'impactWood_medium_001',this.effectiveVolume*.92,.89)){
      this.tone(174,62,.125,'sine',.22)
      return
    }
    this.tone(190, 75, 0.11, 'triangle', 0.34);
    this.noise(0.065, 1600, 'bandpass', 0.28);
  }

  playCastle(): void {
    this.playMove();
    this.tone(270, 135, 0.075, 'triangle', 0.22, 0.09);
    this.noise(0.035, 1200, 'bandpass', 0.14, 0.09);
  }

  playCheck(): void {
    sample('accent','impactBell_heavy_000',this.effectiveVolume*.25,1.2)
    this.tone(520, 440, 0.12, 'sawtooth', 0.12);
    this.tone(780, 660, 0.16, 'triangle', 0.16, 0.03);
  }

  playPromote(): void {
    this.tone(440, 440, 0.12, 'triangle', 0.16, 0);
    this.tone(554, 554, 0.12, 'triangle', 0.16, 0.07);
    this.tone(659, 659, 0.22, 'triangle', 0.2, 0.14);
    this.tone(880, 880, 0.35, 'sine', 0.18, 0.21);
  }

  playGameStart(): void {
    this.tone(330, 330, 0.14, 'triangle', 0.14, 0);
    this.tone(440, 440, 0.2, 'triangle', 0.18, 0.08);
  }

  playGameEnd(victory: boolean): void {
    if (victory) {
      this.tone(392, 392, 0.16, 'triangle', 0.18, 0);
      this.tone(494, 494, 0.16, 'triangle', 0.18, 0.1);
      this.tone(587, 587, 0.2, 'triangle', 0.18, 0.2);
      this.tone(784, 784, 0.55, 'triangle', 0.22, 0.32);
    } else {
      this.tone(330, 293, 0.22, 'triangle', 0.16, 0);
      this.tone(277, 220, 0.45, 'triangle', 0.18, 0.18);
    }
  }

  playIllegal(): void {
    this.tone(150, 110, 0.11, 'square', 0.08);
  }

  /** Crisp, light chime played when reaching a recognized non-gambit opening */
  playOpeningChime(): void {
    this.tone(523.25, 523.25, 0.14, 'sine', 0.08, 0);
    this.tone(659.25, 659.25, 0.22, 'sine', 0.09, 0.06);
  }

  /** Deep sub-bass theatrical boom layered under dramatic gambit hits & checkmate */
  playCinematicBoom(intensity: 'normal' | 'heavy' = 'normal'): void {
    sample('impact','impactPunch_heavy_000',this.effectiveVolume*.61,.77)
    const peak = intensity === 'heavy' ? 0.42 : 0.28;
    this.tone(110, 32, 0.55, 'sine', peak, 0);
    this.tone(160, 46, 0.38, 'triangle', peak * 0.55, 0.01);
    this.noise(0.32, 260, 'lowpass', peak * 0.65, 0);
  }

  // ===== Bespoke Gambit Audio Stings =====

  playGambitSting(category: GambitCategory): void {
    switch (category) {
      case 'royal':
        this.tone(261.6, 261.6, 0.65, 'sawtooth', 0.08, 0);
        this.tone(392.0, 392.0, 0.65, 'triangle', 0.14, 0.06);
        this.tone(523.2, 523.2, 0.8, 'triangle', 0.16, 0.12);
        this.tone(784.0, 784.0, 0.65, 'sine', 0.12, 0.2);
        break;
      case 'fire':
      case 'solar':
        this.noise(0.45, 700, 'lowpass', 0.26, 0);
        this.tone(160, 420, 0.25, 'sawtooth', 0.12, 0);
        this.tone(293.6, 587.3, 0.5, 'triangle', 0.16, 0.08);
        this.tone(440, 880, 0.45, 'sine', 0.12, 0.14);
        break;
      case 'trap':
        this.tone(311, 277, 0.22, 'triangle', 0.18, 0);
        this.tone(233, 220, 0.45, 'sawtooth', 0.09, 0.12);
        this.noise(0.18, 4200, 'highpass', 0.12, 0.05);
        break;
      case 'frost':
        this.tone(1046, 1046, 0.35, 'sine', 0.12, 0);
        this.tone(1318, 1318, 0.35, 'sine', 0.12, 0.06);
        this.tone(1568, 1568, 0.45, 'sine', 0.14, 0.12);
        this.tone(2093, 2093, 0.65, 'sine', 0.1, 0.18);
        break;
      case 'cavalry':
        this.tone(180, 90, 0.09, 'triangle', 0.24, 0);
        this.tone(180, 90, 0.09, 'triangle', 0.22, 0.09);
        this.tone(220, 110, 0.14, 'triangle', 0.26, 0.18);
        this.tone(440, 587, 0.36, 'sawtooth', 0.08, 0.18);
        break;
      case 'siege':
        this.tone(110, 62, 0.55, 'triangle', 0.28, 0);
        this.noise(0.28, 420, 'lowpass', 0.22, 0.04);
        this.tone(165, 110, 0.38, 'triangle', 0.18, 0.12);
        break;
      case 'storm':
        this.noise(0.32, 2200, 'bandpass', 0.28, 0);
        this.tone(880, 220, 0.28, 'sawtooth', 0.11, 0.02);
        this.tone(587, 587, 0.45, 'triangle', 0.12, 0.1);
        break;
      case 'eclipse':
        this.tone(130.8, 123.5, 0.85, 'sawtooth', 0.12, 0);
        this.tone(196, 185, 0.85, 'triangle', 0.14, 0.04);
        this.tone(523, 392, 0.55, 'sine', 0.12, 0.14);
        break;
      case 'phantom':
        this.tone(440, 415, 0.3, 'sine', 0.15, 0);
        this.tone(622, 587, 0.35, 'sine', 0.14, 0.1); // eerie tritone
        this.tone(880, 622, 0.5, 'triangle', 0.11, 0.2);
        this.noise(0.35, 1800, 'bandpass', 0.1, 0.08);
        break;
      case 'blade':
        this.noise(0.14, 3800, 'highpass', 0.22, 0);
        this.tone(920, 460, 0.18, 'triangle', 0.18, 0);
        this.tone(1180, 590, 0.22, 'triangle', 0.16, 0.09);
        break;
      case 'piston':
        this.tone(140, 70, 0.16, 'square', 0.09, 0);
        this.noise(0.24, 2400, 'bandpass', 0.16, 0.06);
        this.tone(523, 523, 0.42, 'triangle', 0.14, 0.14);
        break;
      case 'seismic':
        this.tone(92, 38, 0.58, 'sine', 0.38, 0);
        this.tone(120, 48, 0.45, 'triangle', 0.24, 0.02);
        this.noise(0.34, 320, 'lowpass', 0.28, 0);
        break;
    }
  }
}

export const soundEngine = new SoundEngine();
