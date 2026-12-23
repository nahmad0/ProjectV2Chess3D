import {sample,silence} from './clips'
import type { GambitDefinition } from '../types/chess';

export interface VoiceOption {
  uri: string;
  name: string;
  lang: string;
}

const PREFERRED_VOICE_KEYWORDS = [
  'google uk english male',
  'microsoft guy',
  'microsoft ryan',
  'microsoft davis',
  'daniel',
  'microsoft aria',
  'google us english',
  'microsoft mark',
  'microsoft david',
  'samantha',
  'alex',
  'oliver',
];

/**
 * Recorded countdown and end cues with speech synthesis for variable scripts.
 */
class VoiceEngine {
  private enabled = true;
  private volume = 0.95;
  private voiceURI = '';
  private duckCallback: ((ducked: boolean) => void) | null = null;
  private duckTimeout: ReturnType<typeof setTimeout> | null = null;

  setOptions(options: { enabled: boolean; volume: number; voiceURI: string }): void {
    this.enabled = options.enabled;
    this.volume = Math.max(0, Math.min(1, options.volume));
    this.voiceURI = options.voiceURI;
    if (!this.enabled||!this.volume) {
      this.stop();
    }
  }

  onDuckChange(cb: (ducked: boolean) => void): void {
    this.duckCallback = cb;
  }

  private getSynth(): SpeechSynthesis | null {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return null;
    return window.speechSynthesis;
  }

  listVoices(): VoiceOption[] {
    const synth = this.getSynth();
    if (!synth) return [];
    const voices = synth.getVoices();
    const english = voices.filter((v) => v.lang.toLowerCase().startsWith('en'));
    const list = english.length > 0 ? english : voices;
    return list
      .map((v) => ({ uri: v.voiceURI, name: v.name, lang: v.lang }))
      .sort((a, b) => this.rankVoice(b) - this.rankVoice(a));
  }

  private rankVoice(v: VoiceOption): number {
    const lower = v.name.toLowerCase();
    for (let i = 0; i < PREFERRED_VOICE_KEYWORDS.length; i++) {
      if (lower.includes(PREFERRED_VOICE_KEYWORDS[i])) {
        return 100 - i;
      }
    }
    if (v.lang.toLowerCase() === 'en-gb') return 20;
    if (v.lang.toLowerCase() === 'en-us') return 15;
    return 1;
  }

  private resolveVoice(synth: SpeechSynthesis): SpeechSynthesisVoice | null {
    const voices = synth.getVoices();
    if (voices.length === 0) return null;
    if (this.voiceURI) {
      const exact = voices.find((v) => v.voiceURI === this.voiceURI);
      if (exact) return exact;
    }
    const ranked = this.listVoices();
    if (ranked.length === 0) return null;
    return voices.find((v) => v.voiceURI === ranked[0].uri) ?? null;
  }

  private clearDuckTimer(): void {
    if (this.duckTimeout) {
      clearTimeout(this.duckTimeout);
      this.duckTimeout = null;
    }
  }

  private setDucked(active: boolean): void {
    this.duckCallback?.(active);
  }

  stop(): void {
    silence('voice');
    this.clearDuckTimer();
    this.setDucked(false);
    const synth = this.getSynth();
    if (synth) {
      try {
        synth.cancel();
      } catch {
        // ignore cancel errors in headless browsers
      }
    }
  }

  speak(text: string, opts?: { rate?: number; pitch?: number }): boolean {
    if (!this.enabled || this.volume <= 0.01 || !text.trim()) return false;
    this.stop()
    const clips:Record<string,string>={One:'1',Two:'2',Three:'3',Four:'4','It is a draw.':'tie','Checkmate! White wins!':'game_over','Checkmate! Black wins!':'game_over','COMEBACK':'combo_breaker'}
    const name=clips[text]
    if(name&&!this.voiceURI&&sample('voice',name,this.volume,.93,()=>this.setDucked(false))){
      this.setDucked(true)
      return true
    }
    const synth = this.getSynth();
    if (!synth || typeof SpeechSynthesisUtterance === 'undefined') return false;

    try {
      synth.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      const voice = this.resolveVoice(synth);
      if (voice) utterance.voice = voice;
      utterance.volume = this.volume;
      utterance.rate = opts?.rate ?? 0.92;
      utterance.pitch = opts?.pitch ?? 0.85;

      this.clearDuckTimer();
      this.setDucked(true);

      utterance.onend = () => {
        if(synth.speaking)return
        this.clearDuckTimer();
        this.setDucked(false);
      };
      utterance.onerror = () => {
        if(synth.speaking)return
        this.clearDuckTimer();
        this.setDucked(false);
      };

      // Safety fallback so audio never stays ducked if browser drops onend
      this.duckTimeout = setTimeout(() => {
        this.setDucked(false);
      }, 4500);

      synth.speak(utterance);
      return true;
    } catch {
      this.setDucked(false);
      return false;
    }
  }

  announceGambit(gambit: GambitDefinition, isAcceptedFollowUp = false): boolean {
    const line = isAcceptedFollowUp ? gambit.acceptedVoiceLine : gambit.voiceLine;
    return this.speak(line, {
      rate: isAcceptedFollowUp ? 1.0 : 0.9,
      pitch: isAcceptedFollowUp ? 0.92 : 0.82,
    });
  }

  announceEvent(kind: 'check' | 'checkmate-w' | 'checkmate-b' | 'draw'): boolean {
    switch (kind) {
      case 'check':
        return this.speak('Check!', { rate: 1.02, pitch: 0.92 });
      case 'checkmate-w':
        return this.speak('Checkmate! White wins!', { rate: 0.88, pitch: 0.84 });
      case 'checkmate-b':
        return this.speak('Checkmate! Black wins!', { rate: 0.88, pitch: 0.82 });
      case 'draw':
        return this.speak('It is a draw.', { rate: 0.92, pitch: 0.88 });
    }
  }

  testVoice(): boolean {
    return this.speak("The King's Gambit! Let the board burn!", {
      rate: 0.9,
      pitch: 0.82,
    });
  }
}

export const voiceEngine = new VoiceEngine();
