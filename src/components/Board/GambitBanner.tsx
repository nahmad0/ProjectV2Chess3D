import {
  Cog,
  Crown,
  Flame,
  Ghost,
  Moon,
  Mountain,
  Shield,
  Snowflake,
  Sparkles,
  Sun,
  Swords,
  Target,
  Zap,
} from 'lucide-react';
import type { GambitDefinition, TriggeredGambit } from '../../types/chess';

export function GambitIcon({
  iconKey,
  className = 'h-5 w-5',
}: {
  iconKey: GambitDefinition['iconKey'];
  className?: string;
}) {
  switch (iconKey) {
    case 'crown':
      return <Crown className={className} />;
    case 'flame':
      return <Flame className={className} />;
    case 'sun':
      return <Sun className={className} />;
    case 'snare':
      return <Target className={className} />;
    case 'snowflake':
      return <Snowflake className={className} />;
    case 'shield':
      return <Shield className={className} />;
    case 'bolt':
      return <Zap className={className} />;
    case 'moon':
      return <Moon className={className} />;
    case 'ghost':
      return <Ghost className={className} />;
    case 'sword':
      return <Swords className={className} />;
    case 'cog':
      return <Cog className={className} />;
    case 'mountain':
      return <Mountain className={className} />;
    default:
      return <Sparkles className={className} />;
  }
}

interface GambitBannerProps {
  trigger: TriggeredGambit | null;
}

export function GambitBanner({ trigger }: GambitBannerProps) {
  if (!trigger) return null;
  const { gambit, isAcceptedFollowUp, triggerId } = trigger;

  return (
    <div
      key={triggerId}
      className="gambit-banner-animate pointer-events-none absolute left-1/2 top-4 z-30 w-[min(92%,390px)] rounded-xl border px-4 py-2.5 shadow-2xl backdrop-blur-md"
      style={{
        ['--banner-duration' as string]: isAcceptedFollowUp ? '2100ms' : '3100ms',
        background: `linear-gradient(135deg, rgba(24,22,20,0.92), rgba(38,36,33,0.9))`,
        borderColor: gambit.accentPrimary,
        boxShadow: `0 0 28px ${gambit.glowColor}, 0 12px 30px rgba(0,0,0,0.55)`,
      }}
    >
      <div className="flex items-center gap-3">
        <div
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border"
          style={{
            backgroundColor: `${gambit.accentPrimary}26`,
            borderColor: `${gambit.accentPrimary}88`,
            color: gambit.accentSecondary,
            boxShadow: `0 0 14px ${gambit.glowColor}`,
          }}
        >
          <GambitIcon iconKey={gambit.iconKey} className="h-5 w-5" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <span
              className="rounded px-1.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-[#1c1917]"
              style={{ backgroundColor: gambit.accentPrimary }}
            >
              {isAcceptedFollowUp ? 'ACCEPTED!' : `GAMBIT · ${gambit.eco}`}
            </span>
            <span className="text-[11px] font-semibold text-[#d6d3d1]">
              {gambit.color === 'w' ? 'White' : 'Black'}
            </span>
          </div>
          <div
            className="truncate text-base font-extrabold tracking-tight leading-snug"
            style={{ color: gambit.accentSecondary }}
          >
            {gambit.name}
          </div>
          <div className="truncate text-[11px] text-[#d6d3d1]/90">
            {isAcceptedFollowUp
              ? 'The sacrifice is accepted — fireworks ahead!'
              : gambit.tagline}
          </div>
        </div>
      </div>
    </div>
  );
}
