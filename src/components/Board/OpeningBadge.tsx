import { BookOpen, Sparkles } from 'lucide-react';
import type { ActiveOpeningInfo } from '../../types/chess';

interface OpeningBadgeProps {
  opening: ActiveOpeningInfo | null;
}

/**
 * Compact live opening pill shown above the board or inside the panel header.
 * Smoothly updates as moves evolve (e.g. Italian Game -> Giuoco Piano -> Fried Liver Attack).
 */
export function OpeningBadge({ opening }: OpeningBadgeProps) {
  if (!opening) return null;

  return (
    <div
      key={opening.id}
      className="animate-pop-in flex items-center gap-2 rounded-lg border px-3 py-1.5 shadow-md transition-colors"
      style={{
        backgroundColor: opening.isGambit
          ? `${opening.accentColor}22`
          : 'rgba(38, 36, 33, 0.92)',
        borderColor: opening.isGambit
          ? `${opening.accentColor}aa`
          : 'rgba(255, 255, 255, 0.12)',
      }}
    >
      <span
        className="flex h-5 w-5 shrink-0 items-center justify-center rounded"
        style={{
          backgroundColor: `${opening.accentColor}2e`,
          color: opening.accentColor,
        }}
      >
        {opening.isGambit ? (
          <Sparkles className="h-3.5 w-3.5" />
        ) : (
          <BookOpen className="h-3.5 w-3.5" />
        )}
      </span>

      <span
        className="rounded px-1.5 py-0.5 font-mono text-[10px] font-extrabold text-[#1c1917]"
        style={{ backgroundColor: opening.accentColor }}
      >
        {opening.eco}
      </span>

      <div className="min-w-0 flex-1 flex items-center gap-2">
        <span className="truncate text-xs font-extrabold text-white">
          {opening.name}
        </span>
        <span className="hidden sm:inline truncate text-[11px] text-[#bababa]">
          — {opening.tagline}
        </span>
      </div>
    </div>
  );
}
