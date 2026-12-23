import type { Color, PieceSymbol } from 'chess.js';
import { Bot, Clock, User } from 'lucide-react';
import { MiniPieceIcon } from '../pieces/ChessPieces';

interface PlayerBarProps {
  name: string;
  subtitle?: string;
  rating?: number;
  isBot?: boolean;
  isBotThinking?: boolean;
  color: Color;
  isActive: boolean;
  capturedPieces: PieceSymbol[];
  materialAdvantage: number; // positive when this player is ahead
  clockEnabled: boolean;
  secondsRemaining: number;
  accentColor?: string;
}

function formatClock(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(s / 60);
  const secs = s % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

export function PlayerBar({
  name,
  subtitle,
  rating,
  isBot,
  isBotThinking,
  color,
  isActive,
  capturedPieces,
  materialAdvantage,
  clockEnabled,
  secondsRemaining,
  accentColor,
}: PlayerBarProps) {
  const isLowTime = clockEnabled && secondsRemaining <= 30;
  const victimColor: Color = color === 'w' ? 'b' : 'w';

  return (
    <div data-player={color} data-turn={isActive} className="flex items-center justify-between gap-2 px-1 py-1.5 select-none">
      {/* Left: Avatar + Name + Captured Material */}
      <div className="flex items-center gap-2.5 min-w-0">
        <div
          className={`relative flex h-9 w-9 shrink-0 items-center justify-center rounded-md border transition-all ${
            isActive
              ? 'border-[#81b64c] shadow-[0_0_12px_rgba(129,182,76,0.4)]'
              : 'border-white/10'
          }`}
          style={{
            backgroundColor: accentColor ? `${accentColor}26` : color === 'w' ? '#3d3b37' : '#211f1c',
          }}
        >
          {isBot ? (
            <Bot className="h-5 w-5" style={{ color: accentColor ?? '#81b64c' }} />
          ) : (
            <User className="h-5 w-5 text-[#d6d3d1]" />
          )}
          {isActive && (
            <span className="absolute -right-1 -top-1 h-2.5 w-2.5 rounded-full bg-[#81b64c] ring-2 ring-[#302e2b]" />
          )}
        </div>

        <div className="min-w-0 flex flex-col">
          <div className="flex items-center gap-1.5">
            <span className="truncate text-sm font-bold text-white leading-tight">{name}</span>
            {rating && (
              <span className="text-xs font-medium text-[#989795] leading-tight">({rating})</span>
            )}
            {isBotThinking && (
              <span className="inline-flex items-center gap-1 rounded bg-[#81b64c]/20 px-1.5 py-0.5 text-[10px] font-semibold text-[#a3e635] animate-pulse">
                thinking…
              </span>
            )}
            {subtitle && !isBotThinking && (
              <span className="hidden sm:inline text-[11px] text-[#989795] truncate">· {subtitle}</span>
            )}
          </div>

          {/* Captured pieces row */}
          <div className="flex items-center gap-2 h-4 mt-0.5">
            {capturedPieces.length > 0 && (
              <div className="flex items-center">
                {capturedPieces.slice(0, 12).map((p, i) => (
                  <MiniPieceIcon key={`${p}-${i}`} type={p} color={victimColor} />
                ))}
              </div>
            )}
            {materialAdvantage > 0 && (
              <span className="text-[11px] font-semibold text-[#bababa] ml-0.5">
                +{materialAdvantage}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Right: Optional Chess Clock */}
      {clockEnabled && (
        <div
          className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 font-mono text-base sm:text-lg font-bold tracking-tight transition-colors ${
            isLowTime && isActive
              ? 'bg-[#b91c1c] text-white animate-pulse'
              : isActive
              ? 'bg-[#ffffff] text-[#262421] shadow-md'
              : 'bg-[#262421] text-[#989795]'
          }`}
        >
          <Clock className="h-3.5 w-3.5 opacity-60" />
          {formatClock(secondsRemaining)}
        </div>
      )}
    </div>
  );
}
