import { useEffect, useState } from 'react';
import { Volume2, X } from 'lucide-react';
import type { BoardTheme, GameSettings, VfxIntensity } from '../../types/chess';
import { voiceEngine, type VoiceOption } from '../../audio/voiceEngine';

interface SettingsModalProps {
  open: boolean;
  settings: GameSettings;
  onUpdate: (patch: Partial<GameSettings>) => void;
  onClose: () => void;
}

const BOARD_THEMES: { id: BoardTheme; name: string; light: string; dark: string }[] = [
  { id: 'green', name: 'Classic Green', light: '#ebecd0', dark: '#739552' },
  { id: 'wood', name: 'Walnut Wood', light: '#f0d9b5', dark: '#b58863' },
  { id: 'ice', name: 'Nordic Ice', light: '#eaf0f6', dark: '#6f94b6' },
  { id: 'slate', name: 'Midnight Slate', light: '#d1d5db', dark: '#4b5563' },
];

export function SettingsModal({ open, settings, onUpdate, onClose }: SettingsModalProps) {
  const [voices, setVoices] = useState<VoiceOption[]>([]);

  useEffect(() => {
    if (!open) return;
    const refresh = () => setVoices(voiceEngine.listVoices());
    refresh();
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.addEventListener?.('voiceschanged', refresh);
      return () => {
        window.speechSynthesis.removeEventListener?.('voiceschanged', refresh);
      };
    }
  }, [open]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-xs animate-fade-in">
      <div className="animate-pop-in w-full max-w-md rounded-xl border border-white/10 bg-[#262421] shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
          <h2 className="text-lg font-extrabold text-white">Settings</h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md p-1 text-[#989795] hover:bg-white/10 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-5 p-5 max-h-[80vh] overflow-y-auto">
          {/* Board Theme */}
          <div>
            <label className="text-[11px] font-extrabold uppercase tracking-wider text-[#989795]">
              Board Theme
            </label>
            <div className="mt-2 grid grid-cols-2 gap-2">
              {BOARD_THEMES.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => onUpdate({ boardTheme: t.id })}
                  className={`flex items-center gap-2.5 rounded-lg border p-2 text-left transition ${
                    settings.boardTheme === t.id
                      ? 'border-[#81b64c] bg-[#81b64c]/18'
                      : 'border-white/10 bg-[#312e2b] hover:bg-[#3a3733]'
                  }`}
                >
                  <div className="grid h-8 w-8 shrink-0 grid-cols-2 grid-rows-2 overflow-hidden rounded-sm border border-black/30">
                    <span style={{ backgroundColor: t.light }} />
                    <span style={{ backgroundColor: t.dark }} />
                    <span style={{ backgroundColor: t.dark }} />
                    <span style={{ backgroundColor: t.light }} />
                  </div>
                  <span className="text-xs font-bold text-white">{t.name}</span>
                </button>
              ))}
            </div>
          </div>

          {/* VFX Intensity */}
          <div>
            <label className="text-[11px] font-extrabold uppercase tracking-wider text-[#989795]">
              Gambit VFX Intensity
            </label>
            <div className="mt-2 grid grid-cols-3 gap-2">
              {([
                ['full', 'Full VFX'],
                ['subtle', 'Subtle'],
                ['off', 'Off'],
              ] as [VfxIntensity, string][]).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => onUpdate({ vfxIntensity: id })}
                  className={`rounded-lg border py-2 text-xs font-bold transition ${
                    settings.vfxIntensity === id
                      ? 'border-[#81b64c] bg-[#81b64c]/20 text-white'
                      : 'border-white/10 bg-[#312e2b] text-[#bababa] hover:bg-[#3a3733]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {/* Animation speed */}
          <div>
            <label className="text-[11px] font-extrabold uppercase tracking-wider text-[#989795]">
              Piece Slide Speed
            </label>
            <div className="mt-2 grid grid-cols-3 gap-2">
              {(['fast', 'normal', 'cinematic'] as const).map((spd) => (
                <button
                  key={spd}
                  type="button"
                  onClick={() => onUpdate({ animationSpeed: spd })}
                  className={`rounded-lg border py-2 text-xs font-bold capitalize transition ${
                    settings.animationSpeed === spd
                      ? 'border-[#81b64c] bg-[#81b64c]/20 text-white'
                      : 'border-white/10 bg-[#312e2b] text-[#bababa] hover:bg-[#3a3733]'
                  }`}
                >
                  {spd}
                </button>
              ))}
            </div>
          </div>

          {/* Sound Volume */}
          <div>
            <div className="flex items-center justify-between">
              <label className="text-[11px] font-extrabold uppercase tracking-wider text-[#989795]">
                Sound Effects Volume
              </label>
              <span className="font-mono text-xs font-bold text-[#d6d3d1]">
                {settings.soundEnabled ? `${Math.round(settings.volume * 100)}%` : 'Muted'}
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={settings.volume}
              onChange={(e) =>
                onUpdate({ volume: parseFloat(e.target.value), soundEnabled: true })
              }
              className="mt-2 w-full accent-[#81b64c]"
            />
          </div>

          {/* Voice-Over & Drama */}
          <div className="space-y-2.5 rounded-lg border border-white/10 bg-[#2b2926] p-3">
            <div className="text-[11px] font-extrabold uppercase tracking-wider text-[#facc15]">
              Voice-Over & Dramatic Cutscenes
            </div>
            <ToggleRow
              label="Full Cinematic Gambit Cutscenes"
              checked={settings.cinematicCutscenes}
              onChange={(v) => onUpdate({ cinematicCutscenes: v })}
            />
            <ToggleRow
              label="Gambit Announcer Voice-Over"
              checked={settings.voiceEnabled}
              onChange={(v) => onUpdate({ voiceEnabled: v })}
            />
            <ToggleRow
              label="Speak Regular Opening Names Too"
              checked={settings.openingVoiceEnabled}
              onChange={(v) => onUpdate({ openingVoiceEnabled: v })}
            />
            {settings.voiceEnabled && (
              <div className="space-y-2 pt-1">
                <div className="flex gap-2">
                  <select
                    value={settings.voiceURI}
                    onChange={(e) => onUpdate({ voiceURI: e.target.value })}
                    className="flex-1 min-w-0 rounded-md border border-white/10 bg-[#312e2b] px-2 py-1.5 text-xs text-white outline-none focus:border-[#81b64c]"
                  >
                    <option value="">Auto (Best Announcer)</option>
                    {voices.map((v) => (
                      <option key={v.uri} value={v.uri}>
                        {v.name} ({v.lang})
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() => voiceEngine.testVoice()}
                    className="flex shrink-0 items-center gap-1 rounded-md bg-[#81b64c] px-2.5 py-1.5 text-xs font-extrabold text-[#1c1917] transition hover:bg-[#95cb5e]"
                  >
                    <Volume2 className="h-3.5 w-3.5" />
                    Test
                  </button>
                </div>
                <div>
                  <div className="flex items-center justify-between text-[11px] font-semibold text-[#bababa]">
                    <span>Voice Volume</span>
                    <span className="font-mono">{Math.round(settings.voiceVolume * 100)}%</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.05}
                    value={settings.voiceVolume}
                    onChange={(e) => onUpdate({ voiceVolume: parseFloat(e.target.value) })}
                    className="mt-1 w-full accent-[#81b64c]"
                  />
                </div>
              </div>
            )}
          </div>

          {/* Toggles */}
          <div className="space-y-2">
            <div>
              <ToggleRow
                label="Show Eval Bar (Bot & Explorer)"
                checked={settings.showEvalBar}
                onChange={(v) => onUpdate({ showEvalBar: v })}
              />
              <p className="mt-1 px-1 text-[10px] text-[#989795]">
                Automatically hidden in Local 2-Player and Online Multiplayer games.
              </p>
            </div>
            <ToggleRow
              label="Show Legal Move Dots"
              checked={settings.showLegalMoves}
              onChange={(v) => onUpdate({ showLegalMoves: v })}
            />
            <ToggleRow
              label="Show Board Coordinates"
              checked={settings.showCoordinates}
              onChange={(v) => onUpdate({ showCoordinates: v })}
            />
            <ToggleRow
              label="Auto-Flip in Local 2-Player"
              checked={settings.autoFlipLocal}
              onChange={(v) => onUpdate({ autoFlipLocal: v })}
            />
          </div>
        </div>
      </div>
    </div>
  );
}

function ToggleRow({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (value: boolean) => void;
}) {
  return (
    <button
      type="button"
      onClick={() => onChange(!checked)}
      className="flex w-full items-center justify-between rounded-lg border border-white/10 bg-[#312e2b] px-3.5 py-2.5 text-left transition hover:bg-[#3a3733]"
    >
      <span className="text-xs font-bold text-white">{label}</span>
      <div
        className={`h-5 w-9 rounded-full p-0.5 transition ${
          checked ? 'bg-[#81b64c]' : 'bg-white/15'
        }`}
      >
        <div
          className={`h-4 w-4 rounded-full bg-white transition-transform ${
            checked ? 'translate-x-4' : 'translate-x-0'
          }`}
        />
      </div>
    </button>
  );
}
