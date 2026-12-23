import { useEffect, useRef, useState } from 'react';
import {
  ChevronFirst,
  ChevronLast,
  ChevronLeft,
  ChevronRight,
  Clipboard,
  Check,
  Flag,
  Plus,
  RotateCcw,
  Sparkles,
  Undo2,
} from 'lucide-react';
import type { GameOutcome, MoveRecord } from '../../types/chess';

interface MoveListPanelProps {
  history: MoveRecord[];
  viewPly: number; // -1 = starting position, 0..history.length-1 = move index
  outcome: GameOutcome | null;
  onSelectPly: (ply: number) => void;
  onReplayGambit: (gambitId: string, isAccepted: boolean) => void;
  onFlipBoard: () => void;
  onUndo: () => void;
  onResign: () => void;
  onNewGame: () => void;
  pgn: string;
  canUndo: boolean;
  isExplorerMode?: boolean;
  isOnlineMode?: boolean;
  isSpectator?: boolean;
  drawOfferedByOpponent?: boolean;
  drawOfferPending?: boolean;
  onOfferDraw?: () => void;
  onAcceptDraw?: () => void;
  onDeclineDraw?: () => void;
  headerBadge?: string;
}

export function MoveListPanel({
  history,
  viewPly,
  outcome,
  onSelectPly,
  onReplayGambit,
  onFlipBoard,
  onUndo,
  onResign,
  onNewGame,
  pgn,
  canUndo,
  isExplorerMode = false,
  isOnlineMode = false,
  isSpectator = false,
  drawOfferedByOpponent = false,
  drawOfferPending = false,
  onOfferDraw,
  onAcceptDraw,
  onDeclineDraw,
  headerBadge,
}: MoveListPanelProps) {
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const [copied, setCopied] = useState(false);

  // Auto-scroll to latest move when following live position
  useEffect(() => {
    if (scrollRef.current && viewPly === history.length - 1) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [history.length, viewPly]);

  // Group history into [white, black] rows
  const rows: { moveNum: number; white?: MoveRecord; black?: MoveRecord }[] = [];
  for (let i = 0; i < history.length; i += 2) {
    rows.push({
      moveNum: Math.floor(i / 2) + 1,
      white: history[i],
      black: history[i + 1],
    });
  }

  const handleCopyPgn = () => {
    navigator.clipboard?.writeText(pgn || '').then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    });
  };

  return (
    <div className="flex h-full flex-col bg-[#262421] rounded-lg border border-white/10 overflow-hidden shadow-xl">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-white/10 px-4 py-3">
        <div className="flex items-center gap-2">
          <h2 className="text-sm font-extrabold tracking-wide text-white uppercase">Moves</h2>
          {headerBadge && (
            <span className="rounded bg-[#81b64c]/20 px-2 py-0.5 text-[10px] font-bold text-[#a3e635]">
              {headerBadge}
            </span>
          )}
        </div>
        <button
          type="button"
          onClick={handleCopyPgn}
          disabled={history.length === 0}
          className="flex items-center gap-1 rounded px-2 py-1 text-[11px] font-semibold text-[#bababa] transition hover:bg-[#383632] hover:text-white disabled:opacity-35"
          title="Copy PGN"
        >
          {copied ? <Check className="h-3.5 w-3.5 text-[#81b64c]" /> : <Clipboard className="h-3.5 w-3.5" />}
          {copied ? 'Copied' : 'PGN'}
        </button>
      </div>

      {/* Move Table */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto px-2 py-2 space-y-0.5 min-h-[160px] max-h-[420px] lg:max-h-none">
        {rows.length === 0 ? (
          <div className="flex h-full min-h-[140px] flex-col items-center justify-center text-center px-4 text-[#989795]">
            <Sparkles className="h-7 w-7 text-[#81b64c]/60 mb-2" />
            <p className="text-xs font-semibold text-[#bababa]">No moves yet</p>
            <p className="text-[11px] mt-1">
              Play a classic opening like <span className="text-white font-semibold">1. d4 d5 2. c4</span> or <span className="text-white font-semibold">1. e4 e5 2. f4</span> to unleash gambit VFX!
            </p>
          </div>
        ) : (
          rows.map((row) => (
            <div
              key={row.moveNum}
              className={`grid grid-cols-[34px_1fr_1fr] items-center rounded px-1.5 py-0.5 text-sm ${
                row.moveNum % 2 === 0 ? 'bg-white/[0.03]' : ''
              }`}
            >
              <span className="text-xs font-semibold text-[#7d7b78] tabular-nums">{row.moveNum}.</span>

              {/* White Move */}
              {row.white && (
                <MoveCell
                  move={row.white}
                  isActive={viewPly === row.white.ply}
                  onClick={() => onSelectPly(row.white!.ply)}
                  onReplayGambit={onReplayGambit}
                />
              )}

              {/* Black Move */}
              {row.black ? (
                <MoveCell
                  move={row.black}
                  isActive={viewPly === row.black.ply}
                  onClick={() => onSelectPly(row.black!.ply)}
                  onReplayGambit={onReplayGambit}
                />
              ) : (
                <span />
              )}
            </div>
          ))
        )}

        {/* Outcome banner inline */}
        {outcome && (
          <div className="mt-3 rounded-lg border border-white/10 bg-[#312e2b] px-3 py-2 text-center">
            <p className="text-xs font-extrabold text-[#a3e635] uppercase tracking-wider">
              {outcome.winner === 'draw' ? '½ – ½' : outcome.winner === 'w' ? '1 – 0' : '0 – 1'}
            </p>
            <p className="text-xs text-[#e5e5e5] mt-0.5">{outcome.message}</p>
          </div>
        )}
      </div>

      {/* Playback Scrub Bar */}
      <div className="grid grid-cols-4 gap-1 border-t border-white/10 bg-[#211f1c] px-2 py-1.5">
        <button
          type="button"
          onClick={() => onSelectPly(-1)}
          disabled={viewPly <= -1}
          className="flex items-center justify-center rounded py-1.5 text-[#bababa] transition hover:bg-[#383632] hover:text-white disabled:opacity-30"
          title="First move"
        >
          <ChevronFirst className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={() => onSelectPly(Math.max(-1, viewPly - 1))}
          disabled={viewPly <= -1}
          className="flex items-center justify-center rounded py-1.5 text-[#bababa] transition hover:bg-[#383632] hover:text-white disabled:opacity-30"
          title="Previous move"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={() => onSelectPly(Math.min(history.length - 1, viewPly + 1))}
          disabled={viewPly >= history.length - 1}
          className="flex items-center justify-center rounded py-1.5 text-[#bababa] transition hover:bg-[#383632] hover:text-white disabled:opacity-30"
          title="Next move"
        >
          <ChevronRight className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={() => onSelectPly(history.length - 1)}
          disabled={viewPly >= history.length - 1}
          className="flex items-center justify-center rounded py-1.5 text-[#bababa] transition hover:bg-[#383632] hover:text-white disabled:opacity-30"
          title="Latest move"
        >
          <ChevronLast className="h-4 w-4" />
        </button>
      </div>

      {/* Action Buttons */}
      <div className="flex flex-col gap-2 border-t border-white/10 p-3 bg-[#262421]">
        {isOnlineMode && drawOfferedByOpponent && !outcome && (
          <div className="rounded-lg border border-[#facc15]/40 bg-[#facc15]/10 p-2 text-center">
            <p className="text-[11px] font-bold text-[#fef08a] mb-1.5">
              Opponent offered a draw
            </p>
            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={onAcceptDraw}
                className="rounded bg-[#81b64c] py-1 text-xs font-extrabold text-[#1c1917] hover:bg-[#95cb5e]"
              >
                Accept
              </button>
              <button
                type="button"
                onClick={onDeclineDraw}
                className="rounded bg-[#383632] py-1 text-xs font-bold text-white hover:bg-[#4a4742]"
              >
                Decline
              </button>
            </div>
          </div>
        )}

        {!isExplorerMode && !isSpectator && (
          <div className="grid grid-cols-3 gap-1.5">
            <button
              type="button"
              onClick={onFlipBoard}
              className="flex items-center justify-center gap-1 rounded-md bg-[#383632] py-2 text-xs font-bold text-[#e5e5e5] transition hover:bg-[#45433e]"
              title="Flip Board"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Flip
            </button>
            {isOnlineMode ? (
              <button
                type="button"
                onClick={onOfferDraw}
                disabled={Boolean(outcome) || history.length === 0 || drawOfferPending}
                className="flex items-center justify-center gap-1 rounded-md bg-[#383632] py-2 text-xs font-bold text-[#fde68a] transition hover:bg-[#45433e] disabled:opacity-35"
                title="Offer Draw"
              >
                {drawOfferPending ? 'Sent…' : '½ Draw'}
              </button>
            ) : (
              <button
                type="button"
                onClick={onUndo}
                disabled={!canUndo}
                className="flex items-center justify-center gap-1 rounded-md bg-[#383632] py-2 text-xs font-bold text-[#e5e5e5] transition hover:bg-[#45433e] disabled:opacity-35"
                title="Undo move"
              >
                <Undo2 className="h-3.5 w-3.5" />
                Undo
              </button>
            )}
            <button
              type="button"
              onClick={onResign}
              disabled={Boolean(outcome) || history.length === 0}
              className="flex items-center justify-center gap-1 rounded-md bg-[#383632] py-2 text-xs font-bold text-[#fca5a5] transition hover:bg-[#7f1d1d]/70 disabled:opacity-35"
              title="Resign"
            >
              <Flag className="h-3.5 w-3.5" />
              Resign
            </button>
          </div>
        )}

        <button
          type="button"
          onClick={onNewGame}
          className="chess-3d-btn flex w-full items-center justify-center gap-2 rounded-lg bg-[#81b64c] py-2.5 text-sm font-extrabold text-white"
        >
          <Plus className="h-4 w-4" />
          New Game
        </button>
      </div>
    </div>
  );
}

function MoveCell({
  move,
  isActive,
  onClick,
  onReplayGambit,
}: {
  move: MoveRecord;
  isActive: boolean;
  onClick: () => void;
  onReplayGambit: (gambitId: string, isAccepted: boolean) => void;
}) {
  return (
    <div className="flex items-center gap-1 min-w-0">
      <button
        type="button"
        onClick={onClick}
        className={`rounded px-1.5 py-0.5 font-mono text-xs sm:text-[13px] font-bold transition ${
          isActive
            ? 'bg-[#81b64c]/30 text-white ring-1 ring-[#81b64c]'
            : 'text-[#e7e5e4] hover:bg-white/10'
        }`}
      >
        {move.san}
      </button>
      {move.gambitTrigger && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onReplayGambit(move.gambitTrigger!.gambitId, move.gambitTrigger!.isAcceptedFollowUp);
          }}
          className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full transition hover:scale-125"
          style={{
            backgroundColor: move.gambitTrigger.color,
            color: '#1c1917',
            boxShadow: `0 0 8px ${move.gambitTrigger.color}`,
          }}
          title={`Replay ${move.gambitTrigger.gambitName} VFX`}
        >
          <Sparkles className="h-2.5 w-2.5" />
        </button>
      )}
    </div>
  );
}
