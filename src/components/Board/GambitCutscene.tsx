import type { Color } from 'chess.js';
import type { TriggeredGambit } from '../../types/chess';
import { GambitIcon } from './GambitBanner';

interface GambitCutsceneProps {
  trigger: TriggeredGambit | null;
  checkmateBanner?: Color | 'draw' | null;
}

/**
 * Full-drama theatrical cutscene overlay triggered during live games when a gambit
 * lands, is accepted, or checkmate occurs. Always `pointer-events: none` so fast
 * players are never blocked from making their next move.
 */
export function GambitCutscene({ trigger, checkmateBanner }: GambitCutsceneProps) {
  if (checkmateBanner) {
    const isDraw = checkmateBanner === 'draw';
    const label = isDraw ? 'DRAW' : 'CHECKMATE';
    const sub = isDraw
      ? 'Equal glory — no king falls.'
      : `${checkmateBanner === 'w' ? 'WHITE' : 'BLACK'} CLAIMS VICTORY`;
    const color = isDraw ? '#cbd5e1' : '#facc15';

    return (
      <div
        key={`mate-${checkmateBanner}`}
        className="pointer-events-none fixed inset-0 z-40 flex items-center justify-center overflow-hidden"
      >
        <div
          className="cutscene-vignette absolute inset-0"
          style={{
            ['--cutscene-duration' as string]: '1700ms',
            background: `radial-gradient(circle, rgba(0,0,0,0.22) 20%, rgba(0,0,0,0.82) 100%)`,
          }}
        />
        <div
          className="cutscene-flash absolute inset-0"
          style={{ backgroundColor: isDraw ? '#94a3b8' : '#fef08a' }}
        />
        <div className="relative flex flex-col items-center text-center px-6">
          <div
            className="checkmate-dramatic-text text-5xl sm:text-7xl font-black italic tracking-widest drop-shadow-[0_6px_30px_rgba(0,0,0,0.9)]"
            style={{
              color,
              textShadow: `0 0 36px ${color}88, 0 4px 0 rgba(0,0,0,0.85)`,
            }}
          >
            {label}
          </div>
          <div className="mt-2 rounded-full border border-white/20 bg-black/70 px-4 py-1 text-xs sm:text-sm font-extrabold uppercase tracking-[0.22em] text-white backdrop-blur-sm">
            {sub}
          </div>
        </div>
      </div>
    );
  }

  if (!trigger) return null;
  const { gambit, isAcceptedFollowUp, triggerId } = trigger;

  if (isAcceptedFollowUp) {
    return (
      <div
        key={triggerId}
        className="pointer-events-none fixed inset-0 z-40 overflow-hidden"
      >
        <div
          className="cutscene-flash absolute inset-0"
          style={{ backgroundColor: gambit.accentPrimary, opacity: 0.35 }}
        />
        <div
          className="cutscene-stamp-slam absolute left-1/2 top-1/2 flex flex-col items-center rounded-xl border-4 px-7 py-3 shadow-2xl backdrop-blur-sm"
          style={{
            borderColor: gambit.accentPrimary,
            background: 'rgba(18,16,14,0.88)',
            boxShadow: `0 0 44px ${gambit.glowColor}, 0 18px 40px rgba(0,0,0,0.75)`,
          }}
        >
          <span
            className="text-3xl sm:text-5xl font-black italic uppercase tracking-wider"
            style={{
              color: gambit.accentSecondary,
              textShadow: `0 0 24px ${gambit.glowColor}`,
            }}
          >
            ACCEPTED!
          </span>
          <span className="mt-0.5 text-[11px] font-bold uppercase tracking-[0.22em] text-[#e7e5e4]">
            {gambit.name} · Brace for impact
          </span>
        </div>
      </div>
    );
  }

  return (
    <div
      key={triggerId}
      className="pointer-events-none fixed inset-0 z-40 overflow-hidden"
      style={{ ['--cutscene-duration' as string]: '2800ms' }}
    >
      {/* Dramatic darkened spotlight vignette focusing on the board */}
      <div
        className="cutscene-vignette absolute inset-0"
        style={{
          background: `radial-gradient(circle at center, transparent 24%, rgba(0,0,0,0.58) 70%, rgba(0,0,0,0.88) 100%)`,
        }}
      />

      {/* Quick impact flash frame */}
      <div
        className="cutscene-flash absolute inset-0"
        style={{ backgroundColor: gambit.accentPrimary, opacity: 0.55 }}
      />

      {/* Cinema top letterbox bar */}
      <div
        className="cutscene-letterbox-top absolute left-0 right-0 top-0 h-[10vh] max-h-[82px] bg-[#0b0a09]/95 shadow-2xl flex items-end"
        style={{ borderBottom: `2px solid ${gambit.accentPrimary}` }}
      >
        <div
          className="h-[2px] w-full opacity-70"
          style={{
            background: `linear-gradient(90deg, transparent, ${gambit.accentSecondary}, transparent)`,
          }}
        />
      </div>

      {/* Cinema bottom letterbox bar */}
      <div
        className="cutscene-letterbox-bottom absolute bottom-0 left-0 right-0 h-[10vh] max-h-[82px] bg-[#0b0a09]/95 shadow-2xl flex items-start"
        style={{ borderTop: `2px solid ${gambit.accentPrimary}` }}
      >
        <div
          className="h-[2px] w-full opacity-70"
          style={{
            background: `linear-gradient(90deg, transparent, ${gambit.accentSecondary}, transparent)`,
          }}
        />
      </div>

      {/* Theatrical center-low slanted title ribbon */}
      <div className="absolute inset-x-0 top-[14vh] sm:top-[15vh] flex flex-col items-center px-4 text-center">
        <div
          className="cutscene-title-slam relative overflow-hidden rounded-xl border-2 px-6 sm:px-10 py-3 sm:py-4 shadow-2xl backdrop-blur-md"
          style={{
            borderColor: gambit.accentPrimary,
            background: `linear-gradient(125deg, rgba(16,14,12,0.92), rgba(34,30,26,0.9))`,
            boxShadow: `0 0 55px ${gambit.glowColor}, 0 22px 50px rgba(0,0,0,0.8)`,
          }}
        >
          {/* Metallic light sweep across title card */}
          <div
            className="cutscene-light-sweep pointer-events-none absolute inset-y-0 left-0 w-1/2"
            style={{
              background:
                'linear-gradient(90deg, transparent, rgba(255,255,255,0.34), transparent)',
            }}
          />

          <div className="relative z-10 flex items-center justify-center gap-2.5 mb-1">
            <span
              className="flex h-6 w-6 items-center justify-center rounded-md"
              style={{
                backgroundColor: `${gambit.accentPrimary}30`,
                color: gambit.accentSecondary,
              }}
            >
              <GambitIcon iconKey={gambit.iconKey} className="h-4 w-4" />
            </span>
            <span
              className="rounded px-2 py-0.5 text-[10px] sm:text-[11px] font-black uppercase tracking-[0.2em] text-[#1c1917]"
              style={{ backgroundColor: gambit.accentPrimary }}
            >
              {gambit.color === 'w' ? 'WHITE' : 'BLACK'} GAMBIT · {gambit.eco}
            </span>
          </div>

          <h2
            className="relative z-10 text-2xl sm:text-5xl font-black uppercase tracking-tight leading-none"
            style={{
              color: gambit.accentSecondary,
              textShadow: `0 0 28px ${gambit.glowColor}, 0 3px 0 rgba(0,0,0,0.85)`,
            }}
          >
            {gambit.name}
          </h2>

          <p className="relative z-10 mt-1.5 text-xs sm:text-sm font-semibold tracking-wide text-[#e7e5e4]/95">
            {gambit.tagline}
          </p>
        </div>
      </div>
    </div>
  );
}
