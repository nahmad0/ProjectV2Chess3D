import type { Color } from 'chess.js';
import type { EvalResult } from '../../types/chess';

interface EvalBarProps {
  evaluation: EvalResult;
  orientation: Color;
}

export function EvalBar({ evaluation, orientation }: EvalBarProps) {
  const { cp, mateIn } = evaluation;

  // Convert centipawns to White bar percentage using smooth logistic curve
  let whitePct = 50;
  let label = '0.0';

  if (mateIn !== null) {
    whitePct = cp >= 0 ? 100 : 0;
    label = mateIn === 0 ? '#' : `M${Math.abs(mateIn)}`;
  } else {
    const clamped = Math.max(-1200, Math.min(1200, cp));
    whitePct = 50 + 50 * Math.tanh(clamped / 420);
    const pawns = (cp / 100).toFixed(1);
    label = cp >= 0 ? `+${pawns}` : pawns;
  }

  const isWhiteAdvantage = cp >= 0;
  const whiteHeight = `${whitePct.toFixed(1)}%`;

  return (
    <div
      className="relative flex w-6 sm:w-7 shrink-0 flex-col overflow-hidden rounded-sm bg-[#403d39] border border-black/40 shadow-inner select-none"
      title={`Evaluation: ${label}`}
    >
      {/* Black region is the background */}
      <div
        className={`absolute left-0 right-0 bg-[#f0efe9] transition-all duration-500 ease-out ${
          orientation === 'w' ? 'bottom-0' : 'top-0'
        }`}
        style={{ height: whiteHeight }}
      />

      {/* Numeric readout pinned to the advantaged side */}
      <span
        className={`relative z-10 text-[9px] sm:text-[10px] font-bold leading-none text-center tracking-tighter py-1.5 ${
          isWhiteAdvantage
            ? `text-[#262421] ${orientation === 'w' ? 'mt-auto' : 'mb-auto'}`
            : `text-[#f0efe9] ${orientation === 'w' ? 'mb-auto' : 'mt-auto'}`
        }`}
      >
        {label.replace(/^\+/, '')}
      </span>
    </div>
  );
}
