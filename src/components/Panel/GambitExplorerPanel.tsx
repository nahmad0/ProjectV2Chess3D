import { useMemo, useState } from 'react';
import { Lightbulb, Play, Search, Sparkles, Swords } from 'lucide-react';
import { GAMBIT_CATALOG } from '../../gambits/gambitCatalog';
import type { GambitDefinition } from '../../types/chess';
import { lesson } from '../../gambits/coaching'
import { GambitIcon } from '../Board/GambitBanner';

interface GambitExplorerPanelProps {
  selectedGambitId: string;
  onSelectGambit: (gambit: GambitDefinition) => void;
  onPreviewAnimation: (gambit: GambitDefinition) => void;
  onReplayVfxOnly: (gambit: GambitDefinition) => void;
  onStartPractice: (gambit: GambitDefinition) => void;
  onToggleHint: () => void;
  isPracticing: boolean;
  isPreviewing: boolean;
  showHint: boolean;
  practiceStatus?: string;
}

export function GambitExplorerPanel({
  selectedGambitId,
  onSelectGambit,
  onPreviewAnimation,
  onReplayVfxOnly,
  onStartPractice,
  onToggleHint,
  isPracticing,
  isPreviewing,
  showHint,
  practiceStatus,
}: GambitExplorerPanelProps) {
  const [query, setQuery] = useState('');
  const [sideFilter, setSideFilter] = useState<'all' | 'w' | 'b'>('all');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return GAMBIT_CATALOG.filter((g) => {
      if (sideFilter !== 'all' && g.color !== sideFilter) return false;
      if (!q) return true;
      return (
        g.name.toLowerCase().includes(q) ||
        g.eco.toLowerCase().includes(q) ||
        g.category.toLowerCase().includes(q) ||
        g.description.toLowerCase().includes(q)
      );
    });
  }, [query, sideFilter]);

  const active =
    GAMBIT_CATALOG.find((g) => g.id === selectedGambitId) ?? GAMBIT_CATALOG[0];

  const guide = useMemo(() => lesson(active), [active])
  return (
    <div className="flex h-full min-h-0 flex-col bg-[#262421] rounded-lg border border-white/10 overflow-hidden shadow-xl">
      {/* Header */}
      <div className="border-b border-white/10 px-4 py-3">
        <div className="flex items-center justify-between">
          <h2 className="flex items-center gap-2 text-sm font-extrabold uppercase tracking-wide text-white">
            <Sparkles className="h-4 w-4 text-[#81b64c]" />
            Gambit Explorer
          </h2>
          <span className="rounded bg-white/10 px-2 py-0.5 text-[10px] font-bold text-[#d6d3d1]">
            {GAMBIT_CATALOG.length} lessons
          </span>
        </div>

        {/* Search */}
        <div className="relative mt-2.5">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#989795]" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search gambit, ECO, style..."
            className="w-full rounded-md border border-white/10 bg-[#312e2b] py-1.5 pl-8 pr-3 text-xs text-white placeholder-[#989795] outline-none focus:border-[#81b64c]"
          />
        </div>

        {/* Side filter pills */}
        <div className="mt-2 flex gap-1">
          {([
            ['all', 'All'],
            ['w', 'White'],
            ['b', 'Black'],
          ] as const).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setSideFilter(key)}
              className={`flex-1 rounded py-1 text-[11px] font-bold transition ${
                sideFilter === key
                  ? 'bg-[#81b64c] text-[#1c1917]'
                  : 'bg-[#312e2b] text-[#bababa] hover:bg-[#3d3a36]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Selected Gambit Spotlight Card */}
      <div
        className="border-b border-white/10 p-3.5 overflow-y-auto shrink-0 max-h-[47vh]"
        style={{
          background: `linear-gradient(135deg, ${active.accentPrimary}18, rgba(38,36,33,0.95))`,
        }}
      >
        <div className="flex items-start gap-3">
          <div
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border"
            style={{
              backgroundColor: `${active.accentPrimary}26`,
              borderColor: `${active.accentPrimary}88`,
              color: active.accentSecondary,
            }}
          >
            <GambitIcon iconKey={active.iconKey} className="h-5 w-5" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span
                className="rounded px-1.5 py-0.5 text-[10px] font-extrabold text-[#1c1917]"
                style={{ backgroundColor: active.accentPrimary }}
              >
                {active.eco}
              </span>
              <span className="rounded bg-white/10 px-1.5 py-0.5 text-[10px] font-semibold text-[#d6d3d1]">
                {active.color === 'w' ? 'White' : 'Black'}
              </span>
              <span className="rounded bg-white/10 px-1.5 py-0.5 text-[10px] font-semibold text-[#d6d3d1]">
                {active.difficulty}
              </span>
              <span className="ml-auto font-mono text-[10px] font-bold text-[#bababa]">
                {active.evalHint === 'Study' ? 'Study line' : 'Eval '+active.evalHint}
              </span>
            </div>
            <h3 className="mt-1 text-base font-extrabold text-white leading-tight">{active.name}</h3>
            <p className="mt-1 text-[11px] leading-relaxed text-[#d6d3d1]/90">
              {active.description}
                <span className="block mt-1 text-amber-200">Sample continuation · {active.acceptedContinuation.join(' ')}</span>
            </p>
            <details key={active.id} className="lesson-guide">
              <summary>Defense &amp; key squares</summary>
              <p><strong>{guide.keys}</strong></p>
              <p>Largest material deficit for {active.color==='w'?'White':'Black'} in the sample · {guide.peak} {guide.peak===1?'point':'points'}</p>
              <p>{guide.defense}</p>
              <p><strong>Alternative</strong> · {guide.alternative}</p>
              {active.id==='evans-gambit' && <p>In the 1820s, Welsh captain William Davies Evans tried the b4 idea against Alexander McDonnell after castling. <a href="https://www.chess.com/article/view/the-evans-gambit-a-history" target="_blank" rel="noreferrer">History ↗</a></p>}
              {active.id==='study-c89' && <p>Frank Marshall used this pawn sacrifice against José Raúl Capablanca at the Manhattan Chess Club in 1918. <a href="https://en.chessbase.com/newsroom/post/learn-to-play-the-marshall-attack" target="_blank" rel="noreferrer">Game history ↗</a></p>}
              {active.id==='halloween-gambit' && <p>In 1888 Oskar Cordel described this knight sacrifice in games at Leipzig, long before it acquired its Halloween nickname. <a href="https://www.chess.com/blog/DragonB12/chess-openings-explained-halloween-gambit" target="_blank" rel="noreferrer">Opening history ↗</a></p>}
              <a href="https://github.com/lichess-org/chess-openings" target="_blank" rel="noreferrer">Opening reference ↗</a>
            </details>
            <div className="mt-2 flex flex-wrap gap-1 font-mono text-[10px] text-[#e5e5e5]">
              {active.moves.map((m, idx) => (
                <span
                  key={`${m}-${idx}`}
                  className="rounded bg-black/30 px-1.5 py-0.5 border border-white/10"
                >
                  {idx % 2 === 0 ? `${Math.floor(idx / 2) + 1}.` : ''}
                  {m}
                </span>
              ))}
            </div>
          </div>
        </div>

        {/* Action buttons */}
        <div className="mt-3 grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => onPreviewAnimation(active)}
            disabled={isPreviewing}
            className="chess-3d-btn flex items-center justify-center gap-1.5 rounded-lg bg-[#81b64c] py-2 text-xs font-extrabold text-white disabled:opacity-60"
          >
            <Play className="h-3.5 w-3.5 fill-current" />
            {isPreviewing ? 'Playing…' : 'Preview Line'}
          </button>
          <button
            type="button"
            onClick={() => onStartPractice(active)}
            className="flex items-center justify-center gap-1.5 rounded-lg border border-white/15 bg-[#383632] py-2 text-xs font-extrabold text-white transition hover:bg-[#46433e]"
          >
            <Swords className="h-3.5 w-3.5 text-[#facc15]" />
            Practice It
          </button>
        </div>

        <div className="mt-2 flex gap-2">
          <button
            type="button"
            onClick={() => onReplayVfxOnly(active)}
            className="flex-1 flex items-center justify-center gap-1.5 rounded-md border border-white/10 bg-black/25 py-1.5 text-[11px] font-bold text-[#e5e5e5] transition hover:bg-black/40"
          >
            <Sparkles className="h-3 w-3" style={{ color: active.accentPrimary }} />
            Replay effect
          </button>
          {isPracticing && (
            <button
              type="button"
              onClick={onToggleHint}
              className={`flex items-center justify-center gap-1 rounded-md border px-2.5 py-1.5 text-[11px] font-bold transition ${
                showHint
                  ? 'border-[#facc15] bg-[#facc15]/20 text-[#fef08a]'
                  : 'border-white/10 bg-black/25 text-[#d6d3d1] hover:bg-black/40'
              }`}
            >
              <Lightbulb className="h-3 w-3" />
              Hint
            </button>
          )}
        </div>

        {practiceStatus && (
          <div className="mt-2 rounded-md border border-white/10 bg-black/30 px-2.5 py-1.5 text-[11px] font-semibold text-[#fde68a]">
            {practiceStatus}
          </div>
        )}
      </div>

      {/* Scrollable Gambit Roster */}
      <div className="flex-1 overflow-y-auto p-2 space-y-1 min-h-[96px] max-h-[340px] lg:max-h-none lg:min-h-0">
        {filtered.map((g) => {
          const isSelected = g.id === active.id;
          return (
            <button
              key={g.id}
              type="button"
              onClick={() => onSelectGambit(g)}
              className={`flex w-full items-center gap-2.5 rounded-lg border px-2.5 py-2 text-left transition ${
                isSelected
                  ? 'border-[#81b64c]/70 bg-[#363430] shadow-sm'
                  : 'border-transparent bg-transparent hover:bg-[#312e2b]'
              }`}
            >
              <span
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md"
                style={{
                  backgroundColor: `${g.accentPrimary}22`,
                  color: g.accentPrimary,
                }}
              >
                <GambitIcon iconKey={g.iconKey} className="h-4 w-4" />
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="truncate text-xs font-bold text-white">{g.name}</span>
                  <span className="text-[10px] font-mono font-semibold text-[#989795] shrink-0">
                    {g.eco}
                  </span>
                </div>
                <div className="flex items-center gap-1.5 text-[10px] text-[#989795]">
                  <span
                    className="h-1.5 w-1.5 rounded-full"
                    style={{ backgroundColor: g.accentPrimary }}
                  />
                  <span>{g.color === 'w' ? 'White' : 'Black'}</span>
                  <span>·</span>
                  <span>{g.difficulty}</span>
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}


