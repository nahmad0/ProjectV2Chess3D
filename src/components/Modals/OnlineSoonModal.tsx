import { Globe, Layers, ShieldCheck, Users, X } from 'lucide-react';

interface OnlineSoonModalProps {
  open: boolean;
  onClose: () => void;
  onPlayLocal: () => void;
}

export function OnlineSoonModal({ open, onClose, onPlayLocal }: OnlineSoonModalProps) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-xs animate-fade-in">
      <div className="animate-pop-in w-full max-w-md rounded-xl border border-white/15 bg-[#262421] p-6 shadow-2xl relative">
        <button
          type="button"
          onClick={onClose}
          className="absolute right-3 top-3 rounded-md p-1 text-[#989795] hover:bg-white/10 hover:text-white"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#81b64c]/20 text-[#81b64c] ring-1 ring-[#81b64c]/40">
          <Globe className="h-6 w-6" />
        </div>

        <div className="mt-4 flex items-center gap-2">
          <h2 className="text-xl font-black text-white">Online Multiplayer</h2>
          <span className="rounded bg-[#81b64c]/20 px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-[#a3e635]">
            Coming Soon
          </span>
        </div>

        <p className="mt-2 text-sm text-[#bababa] leading-relaxed">
          GambitChess is already architected around a decoupled <code className="rounded bg-black/40 px-1.5 py-0.5 text-[#fde68a]">GameTransport</code> protocol so real-time online rooms can plug right in with zero rewrites to the board, bot, or VFX engine.
        </p>

        <div className="mt-4 space-y-2 rounded-lg border border-white/10 bg-[#312e2b] p-3 text-xs text-[#d6d3d1]">
          <div className="flex items-center gap-2">
            <Users className="h-4 w-4 text-[#81b64c]" />
            Private room links & instant rematch codes
          </div>
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-[#38bdf8]" />
            Server-authoritative clocks & move validation
          </div>
          <div className="flex items-center gap-2">
            <Layers className="h-4 w-4 text-[#facc15]" />
            Synced gambit VFX triggers on both screens
          </div>
        </div>

        <div className="mt-5 flex gap-2">
          <button
            type="button"
            onClick={() => {
              onClose();
              onPlayLocal();
            }}
            className="chess-3d-btn flex-1 rounded-lg bg-[#81b64c] py-2.5 text-sm font-extrabold text-white"
          >
            Play Local 2P Now
          </button>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-[#383632] px-4 py-2.5 text-sm font-bold text-white hover:bg-[#46433e]"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
