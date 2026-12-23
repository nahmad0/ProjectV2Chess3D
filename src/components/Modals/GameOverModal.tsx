import { RotateCcw, Sparkles, Trophy, X } from 'lucide-react';
import type { GameOutcome, MoveRecord } from '../../types/chess';

interface GameOverModalProps {
  outcome: GameOutcome | null;
  history: MoveRecord[];
  onClose: () => void;
  onRematch: () => void;
}

export function GameOverModal({ outcome, history, onClose, onRematch }: GameOverModalProps) {
  if (!outcome) return null;

  const gambitsSeen = Array.from(
    new Map(
      history
        .filter((m) => m.gambitTrigger && !m.gambitTrigger.isAcceptedFollowUp)
        .map((m) => [m.gambitTrigger!.gambitId, m.gambitTrigger!])
    ).values()
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs animate-fade-in">
      <div className="animate-pop-in w-full max-w-sm rounded-xl border border-white/15 bg-[#262421] p-6 text-center shadow-2xl relative">
        <button
          type="button"
          onClick={onClose}
          className="absolute right-3 top-3 rounded-md p-1 text-[#989795] hover:bg-white/10 hover:text-white"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#81b64c]/20 text-[#facc15] ring-2 ring-[#81b64c]/40">
          <Trophy className="h-7 w-7" />
        </div>

        <h2 className="mt-4 text-2xl font-black text-white">
          {outcome.winner === 'draw'
            ? 'Draw!'
            : outcome.winner === 'w'
            ? 'White Wins!'
            : 'Black Wins!'}
        </h2>
        <p className="mt-1 text-sm font-medium text-[#bababa]">{outcome.message}</p>

        <div className="mt-4 grid grid-cols-2 gap-2 rounded-lg border border-white/10 bg-[#312e2b] p-3 text-xs">
          <div>
            <div className="text-[#989795] font-semibold">Moves</div>
            <div className="mt-0.5 text-base font-extrabold text-white">
              {Math.ceil(history.length / 2)}
            </div>
          </div>
          <div>
            <div className="text-[#989795] font-semibold">Gambits</div>
            <div className="mt-0.5 text-base font-extrabold text-[#facc15]">
              {gambitsSeen.length}
            </div>
          </div>
        </div>

        {gambitsSeen.length > 0 && (
          <div className="mt-3 flex flex-wrap justify-center gap-1.5">
            {gambitsSeen.map((g) => (
              <span
                key={g.gambitId}
                className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold text-[#1c1917]"
                style={{ backgroundColor: g.color }}
              >
                <Sparkles className="h-3 w-3" />
                {g.gambitName}
              </span>
            ))}
          </div>
        )}

        <div className="mt-5 grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-[#383632] py-2.5 text-sm font-bold text-white transition hover:bg-[#46433e]"
          >
            Review Board
          </button>
          <button
            type="button"
            onClick={onRematch}
            className="chess-3d-btn flex items-center justify-center gap-1.5 rounded-lg bg-[#81b64c] py-2.5 text-sm font-extrabold text-white"
          >
            <RotateCcw className="h-4 w-4" />
            Rematch
          </button>
        </div>
      </div>
    </div>
  );
}
