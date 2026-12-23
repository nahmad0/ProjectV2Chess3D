import { useState } from 'react';
import { Bot, Sparkles, Users, X } from 'lucide-react';
import {
  BOT_PROFILES,
  TIME_CONTROLS,
  type BotDifficulty,
  type ClockConfig,
  type GameMode,
  type SidePreference,
} from '../../types/chess';

interface NewGameModalProps {
  open: boolean;
  defaultMode?: GameMode;
  defaultDifficulty: BotDifficulty;
  defaultBotLovesGambits: boolean;
  defaultTimeControl: ClockConfig;
  onClose: () => void;
  onStart: (options: {
    mode: GameMode;
    side: SidePreference;
    botDifficulty: BotDifficulty;
    botLovesGambits: boolean;
    timeControl: ClockConfig;
  }) => void;
}

export function NewGameModal({
  open,
  defaultMode = 'bot',
  defaultDifficulty,
  defaultBotLovesGambits,
  defaultTimeControl,
  onClose,
  onStart,
}: NewGameModalProps) {
  const [mode, setMode] = useState<GameMode>(defaultMode === 'explorer' ? 'bot' : defaultMode);
  const [side, setSide] = useState<SidePreference>('white');
  const [difficulty, setDifficulty] = useState<BotDifficulty>(defaultDifficulty);
  const [botLovesGambits, setBotLovesGambits] = useState(defaultBotLovesGambits);
  const [timeControl, setTimeControl] = useState<ClockConfig>(defaultTimeControl);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-xs animate-fade-in">
      <div className="animate-pop-in w-full max-w-md rounded-xl border border-white/10 bg-[#262421] shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
          <h2 className="text-lg font-extrabold text-white">New Game</h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md p-1 text-[#989795] hover:bg-white/10 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-5 p-5">
          {/* Mode */}
          <div>
            <label className="text-[11px] font-extrabold uppercase tracking-wider text-[#989795]">
              Game Mode
            </label>
            <div className="mt-2 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setMode('bot')}
                className={`flex items-center justify-center gap-2 rounded-lg border py-2.5 text-sm font-bold transition ${
                  mode === 'bot'
                    ? 'border-[#81b64c] bg-[#81b64c]/20 text-white'
                    : 'border-white/10 bg-[#312e2b] text-[#bababa] hover:bg-[#3a3733]'
                }`}
              >
                <Bot className="h-4 w-4 text-[#81b64c]" />
                Play vs Bot
              </button>
              <button
                type="button"
                onClick={() => setMode('local')}
                className={`flex items-center justify-center gap-2 rounded-lg border py-2.5 text-sm font-bold transition ${
                  mode === 'local'
                    ? 'border-[#81b64c] bg-[#81b64c]/20 text-white'
                    : 'border-white/10 bg-[#312e2b] text-[#bababa] hover:bg-[#3a3733]'
                }`}
              >
                <Users className="h-4 w-4 text-[#38bdf8]" />
                Local 2-Player
              </button>
            </div>
          </div>

          {/* Bot Settings */}
          {mode === 'bot' && (
            <>
              <div>
                <label className="text-[11px] font-extrabold uppercase tracking-wider text-[#989795]">
                  Choose Opponent
                </label>
                <div className="mt-2 grid grid-cols-2 gap-2">
                  {(Object.keys(BOT_PROFILES) as BotDifficulty[]).map((key) => {
                    const p = BOT_PROFILES[key];
                    const selected = difficulty === key;
                    return (
                      <button
                        key={key}
                        type="button"
                        onClick={() => setDifficulty(key)}
                        className={`flex flex-col items-start rounded-lg border p-2.5 text-left transition ${
                          selected
                            ? 'border-[#81b64c] bg-[#81b64c]/18'
                            : 'border-white/10 bg-[#312e2b] hover:bg-[#3a3733]'
                        }`}
                      >
                        <div className="flex w-full items-center justify-between">
                          <span className="text-sm font-extrabold text-white">{p.name}</span>
                          <span
                            className="text-[11px] font-mono font-bold"
                            style={{ color: p.accent }}
                          >
                            {p.rating}
                          </span>
                        </div>
                        <span className="mt-0.5 text-[10px] text-[#989795] line-clamp-1">
                          {p.subtitle}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Bot gambit toggle */}
              <button
                type="button"
                onClick={() => setBotLovesGambits((v) => !v)}
                className="flex w-full items-center justify-between rounded-lg border border-white/10 bg-[#312e2b] px-3.5 py-2.5 text-left transition hover:bg-[#3a3733]"
              >
                <div className="flex items-center gap-2.5">
                  <Sparkles className="h-4 w-4 text-[#facc15]" />
                  <div>
                    <div className="text-xs font-bold text-white">Bot Loves Gambits</div>
                    <div className="text-[10px] text-[#989795]">
                      Bot steers into iconic gambit openings for more VFX
                    </div>
                  </div>
                </div>
                <div
                  className={`h-5 w-9 rounded-full p-0.5 transition ${
                    botLovesGambits ? 'bg-[#81b64c]' : 'bg-white/15'
                  }`}
                >
                  <div
                    className={`h-4 w-4 rounded-full bg-white transition-transform ${
                      botLovesGambits ? 'translate-x-4' : 'translate-x-0'
                    }`}
                  />
                </div>
              </button>

              {/* Side Picker */}
              <div>
                <label className="text-[11px] font-extrabold uppercase tracking-wider text-[#989795]">
                  Play As
                </label>
                <div className="mt-2 grid grid-cols-3 gap-2">
                  {([
                    ['white', '♔ White'],
                    ['random', '🎲 Random'],
                    ['black', '♚ Black'],
                  ] as const).map(([key, label]) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setSide(key)}
                      className={`rounded-lg border py-2 text-xs font-bold transition ${
                        side === key
                          ? 'border-[#81b64c] bg-[#81b64c]/20 text-white'
                          : 'border-white/10 bg-[#312e2b] text-[#bababa] hover:bg-[#3a3733]'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>
            </>
          )}

          {/* Time Control */}
          <div>
            <label className="text-[11px] font-extrabold uppercase tracking-wider text-[#989795]">
              Time Control
            </label>
            <div className="mt-2 grid grid-cols-3 gap-2">
              {TIME_CONTROLS.map((tc) => (
                <button
                  key={tc.label}
                  type="button"
                  onClick={() => setTimeControl(tc)}
                  className={`rounded-lg border py-1.5 text-xs font-bold transition ${
                    timeControl.label === tc.label
                      ? 'border-[#81b64c] bg-[#81b64c]/20 text-white'
                      : 'border-white/10 bg-[#312e2b] text-[#bababa] hover:bg-[#3a3733]'
                  }`}
                >
                  {tc.label}
                </button>
              ))}
            </div>
          </div>

          {/* Start button */}
          <button
            type="button"
            onClick={() => {
              onStart({
                mode,
                side,
                botDifficulty: difficulty,
                botLovesGambits,
                timeControl,
              });
              onClose();
            }}
            className="chess-3d-btn w-full rounded-lg bg-[#81b64c] py-3 text-base font-extrabold text-white"
          >
            Start Game
          </button>
        </div>
      </div>
    </div>
  );
}
