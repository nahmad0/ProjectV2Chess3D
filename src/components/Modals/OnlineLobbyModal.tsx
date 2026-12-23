import { useEffect, useState } from 'react';
import { Clock, Globe, Plus, RefreshCw, Users, X } from 'lucide-react';
import {
  TIME_CONTROLS,
  type ClockConfig,
  type SidePreference,
} from '../../types/chess';
import { savedSeats } from '../../transport/onlineTransport';
import type { PublicRoomSummary } from '../../types/protocol';

interface OnlineLobbyModalProps {
  open: boolean;
  defaultName: string;
  initialJoinCode?: string;
  rooms: PublicRoomSummary[];
  errorMessage?: string | null;
  onRefreshRooms: () => void;
  onCreateRoom: (opts: {
    name: string;
    side: SidePreference;
    timeControl: ClockConfig;
    isPublic: boolean;
  }) => void;
  onJoinRoom: (opts: { roomCode: string; name: string }) => void;
  onClose: () => void;
}

export function OnlineLobbyModal({
  open,
  defaultName,
  initialJoinCode = '',
  rooms,
  errorMessage,
  onRefreshRooms,
  onCreateRoom,
  onJoinRoom,
  onClose,
}: OnlineLobbyModalProps) {
  const [name, setName] = useState(defaultName || 'Player');
  const [tab, setTab] = useState<'create' | 'join'>(initialJoinCode ? 'join' : 'create');
  const [side, setSide] = useState<SidePreference>('random');
  const [timeControl, setTimeControl] = useState<ClockConfig>(TIME_CONTROLS[3]); // 5+0 default
  const [isPublic, setIsPublic] = useState(true);
  const [joinCode, setJoinCode] = useState(initialJoinCode.toUpperCase());

  useEffect(() => {
    if (open) {
      if (initialJoinCode) {
        setTab('join');
        setJoinCode(initialJoinCode.toUpperCase());
      }
      onRefreshRooms();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, initialJoinCode]);

  if (!open) return null;
  const seats = savedSeats();

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-xs animate-fade-in">
      <div className="animate-pop-in w-full max-w-lg rounded-xl border border-white/15 bg-[#17191e] shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#d3a762]/20 text-[#d3a762]">
              <Globe className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-lg font-black text-white leading-none">Play Online</h2>
              <p className="text-[11px] text-[#b1b2ba] mt-0.5">
                Invite a friend or find an open table
              </p>
            </div>
          </div>
          <button
            type="button"
            aria-label="Close online lobby"
            onClick={onClose}
            className="rounded-md p-1 text-[#b1b2ba] hover:bg-white/10 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-4 p-5 max-h-[calc(100dvh-8rem)] overflow-y-auto">
          {/* Display Name */}
          <div>
            <label className="text-[11px] font-extrabold uppercase tracking-wider text-[#b1b2ba]">
              Display Name
            </label>
            <input
              type="text"
              maxLength={24}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Your name..."
              className="mt-1.5 w-full rounded-lg border border-white/10 bg-[#22252b] px-3 py-2 text-sm font-semibold text-white outline-none focus:border-[#d3a762]"
            />
          </div>

          {seats.length > 0 && (
            <section>
              <h3 className="mb-2 text-xs font-bold uppercase tracking-widest text-amber-200">Resume game</h3>
              <div className="max-h-32 space-y-1.5 overflow-y-auto">
                {seats.map(item => (
                  <button key={item.code} type="button" title={item.code}
                    onClick={() => onJoinRoom({roomCode:item.code,name:name.trim() || 'Player'})}
                    className="flex w-full items-center justify-between gap-2 rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-left text-xs hover:bg-white/10">
                    <span className="truncate">
                      <strong>{item.opponent ? 'vs ' + item.opponent : 'Table'} · {item.code.slice(0,6)}</strong>
                      <span className="block text-white/65">
                        {item.updated ? [item.side === 'w' ? 'White' : 'Black', item.status, item.moves + ' plies'].join(' · ') : 'Saved seat'}
                      </span>
                    </span>
                    <span className="text-amber-200">{item.status === 'finished' ? 'Review' : 'Resume'} →</span>
                  </button>
                ))}
              </div>
              <p className="mt-1 text-[11px] text-white/60">Saved in this browser. Clocks keep running while away.</p>
            </section>
          )}
          {/* Mode Tabs */}
          <div className="grid grid-cols-2 gap-1.5 rounded-lg bg-[#101217] p-1">
            <button
              type="button"
              onClick={() => setTab('create')}
              className={`flex items-center justify-center gap-1.5 rounded-md py-2 text-xs font-extrabold transition ${
                tab === 'create'
                  ? 'bg-[#363430] text-white shadow'
                  : 'text-[#b1b2ba] hover:text-white'
              }`}
            >
              <Plus className="h-3.5 w-3.5 text-[#d3a762]" />
              Create Room
            </button>
            <button
              type="button"
              onClick={() => setTab('join')}
              className={`flex items-center justify-center gap-1.5 rounded-md py-2 text-xs font-extrabold transition ${
                tab === 'join'
                  ? 'bg-[#363430] text-white shadow'
                  : 'text-[#b1b2ba] hover:text-white'
              }`}
            >
              <Users className="h-3.5 w-3.5 text-[#38bdf8]" />
              Join / Browse
            </button>
          </div>

          {errorMessage && (
            <div className="rounded-lg border border-red-500/40 bg-red-950/50 px-3 py-2 text-xs font-semibold text-red-200">
              {errorMessage}
            </div>
          )}

          {tab === 'create' ? (
            <div className="space-y-4">
              <div>
                <label className="text-[11px] font-extrabold uppercase tracking-wider text-[#b1b2ba]">
                  Play As
                </label>
                <div className="mt-1.5 grid grid-cols-3 gap-2">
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
                          ? 'border-[#d3a762] bg-[#d3a762]/20 text-white'
                          : 'border-white/10 bg-[#22252b] text-[#bababa] hover:bg-[#3a3733]'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="text-[11px] font-extrabold uppercase tracking-wider text-[#b1b2ba]">
                  Time Control
                </label>
                <div className="mt-1.5 grid grid-cols-3 gap-2">
                  {TIME_CONTROLS.map((tc) => (
                    <button
                      key={tc.label}
                      type="button"
                      onClick={() => setTimeControl(tc)}
                      className={`rounded-lg border py-1.5 text-xs font-bold transition ${
                        timeControl.label === tc.label
                          ? 'border-[#d3a762] bg-[#d3a762]/20 text-white'
                          : 'border-white/10 bg-[#22252b] text-[#bababa] hover:bg-[#3a3733]'
                      }`}
                    >
                      {tc.label}
                    </button>
                  ))}
                </div>
              </div>

              <button
                type="button"
                aria-pressed={isPublic}
                onClick={() => setIsPublic((v) => !v)}
                className="flex w-full items-center justify-between rounded-lg border border-white/10 bg-[#22252b] px-3.5 py-2.5 text-left transition hover:bg-[#3a3733]"
              >
                <div>
                  <div className="text-xs font-bold text-white">List in Public Lobby</div>
                  <div className="text-[10px] text-[#b1b2ba]">
                    Uncheck for an invite-only private room
                  </div>
                </div>
                <div
                  className={`h-5 w-9 rounded-full p-0.5 transition ${
                    isPublic ? 'bg-[#d3a762]' : 'bg-white/15'
                  }`}
                >
                  <div
                    className={`h-4 w-4 rounded-full bg-white transition-transform ${
                      isPublic ? 'translate-x-4' : 'translate-x-0'
                    }`}
                  />
                </div>
              </button>

              <button
                type="button"
                onClick={() =>
                  onCreateRoom({
                    name: name.trim() || 'Player',
                    side,
                    timeControl,
                    isPublic,
                  })
                }
                className="w-full rounded-lg border-b-4 border-amber-800 bg-[#d3a762] py-3 text-sm font-extrabold text-black"
              >
                Create Room & Wait for Opponent
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              <div>
                <label className="text-[11px] font-extrabold uppercase tracking-wider text-[#b1b2ba]">
                  Room Code
                </label>
                <div className="mt-1.5 flex gap-2">
                  <input
                    type="text"
                    maxLength={32}
                    value={joinCode}
                    onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                    placeholder="e.g. A7K9P2"
                    className="min-w-0 flex-1 rounded-lg border border-white/10 bg-[#22252b] px-3 py-2 font-mono text-sm font-bold tracking-widest text-white uppercase outline-none focus:border-[#d3a762]"
                  />
                  <button
                    type="button"
                    disabled={joinCode.trim().length < 4}
                    onClick={() =>
                      onJoinRoom({
                        roomCode: joinCode.trim().toUpperCase(),
                        name: name.trim() || 'Player',
                      })
                    }
                    className="rounded-lg border-b-4 border-amber-800 bg-[#d3a762] px-5 py-2 text-sm font-extrabold text-white disabled:opacity-40"
                  >
                    Join
                  </button>
                </div>
              </div>

              {/* Public Open Rooms */}
              <div>
                <div className="flex items-center justify-between">
                  <label className="text-[11px] font-extrabold uppercase tracking-wider text-[#b1b2ba]">
                    Open Rooms ({rooms.length})
                  </label>
                  <button
                    type="button"
                    onClick={onRefreshRooms}
                    className="flex items-center gap-1 rounded px-2 py-0.5 text-[11px] font-semibold text-[#bababa] hover:bg-white/10 hover:text-white"
                  >
                    <RefreshCw className="h-3 w-3" />
                    Refresh
                  </button>
                </div>

                <div className="mt-2 max-h-[190px] space-y-1.5 overflow-y-auto pr-1">
                  {rooms.length === 0 ? (
                    <div className="rounded-lg border border-dashed border-white/10 bg-[#101217]/60 px-3 py-5 text-center text-xs text-[#b1b2ba]">
                      No open public rooms right now. Create one to get started!
                    </div>
                  ) : (
                    rooms.map((r) => (
                      <div
                        key={r.roomCode}
                        className="flex items-center justify-between rounded-lg border border-white/10 bg-[#22252b] px-3 py-2"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="truncate text-xs font-extrabold text-white">
                              {r.hostName}
                            </span>
                            <span className="rounded bg-black/30 px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#a3e635]">
                              {r.roomCode}
                            </span>
                          </div>
                          <div className="mt-0.5 flex items-center gap-2 text-[10px] text-[#b1b2ba]">
                            <span className="flex items-center gap-1">
                              <Clock className="h-3 w-3" />
                              {r.timeControlLabel}
                            </span>
                            <span>·</span>
                            <span>Host plays {r.hostColor === 'w' ? 'White' : 'Black'}</span>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            onJoinRoom({
                              roomCode: r.roomCode,
                              name: name.trim() || 'Player',
                            })
                          }
                          className="rounded-md bg-[#d3a762] px-3 py-1.5 text-xs font-extrabold text-[#1c1917] transition hover:bg-[#95cb5e]"
                        >
                          Join
                        </button>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
