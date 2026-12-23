import {
  Bot,
  Globe,
  Settings,
  Sparkles,
  Users,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { NavTab } from '../../types/chess';

interface SideNavProps {
  menu:()=>void;
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  soundEnabled: boolean;
  onToggleSound: () => void;
  onOpenSettings: () => void;
}

const NAV_ITEMS: { id: NavTab; label: string; icon: React.ComponentType<{ className?: string }>; badge?: string }[] = [
  { id: 'play', label: 'Play Bot', icon: Bot },
  { id: 'gambits', label: 'Gambits', icon: Sparkles },
  { id: 'local', label: 'Local 2P', icon: Users },
  { id: 'online', label: 'Online', icon: Globe, badge: 'Live' },
];

export function SideNav({
  menu,activeTab,
  onSelectTab,
  soundEnabled,
  onToggleSound,
  onOpenSettings,
}: SideNavProps) {
  return (
    <aside className="flex w-full shrink-0 flex-row items-center justify-between border-b border-white/10 bg-[#262421] px-3 py-2 lg:h-full lg:w-[168px] lg:flex-col lg:items-stretch lg:border-b-0 lg:border-r lg:px-0 lg:py-4">
      {/* Logo */}
      <button
        type="button"
        onClick={menu} title="Main menu"
        className="flex items-center gap-2 lg:px-4 lg:pb-5 text-left group"
      >
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#81b64c] text-[#1c1917] shadow-[0_3px_0_#5d8a31] font-black text-lg transition group-hover:bg-[#95cb5e]">
          ♞
        </div>
        <div className="flex flex-col leading-none">
          <span className="text-base font-extrabold tracking-tight text-white">
            Gambit <span className="text-[#81b64c]">Chess</span>
          </span>
          <span className="hidden lg:block text-[10px] font-semibold uppercase tracking-widest text-[#989795] mt-0.5">
            Main menu
          </span>
        </div>
      </button>

      {/* Main Nav Links */}
      <nav className="flex flex-row items-center gap-1 lg:flex-col lg:items-stretch lg:gap-0.5 lg:flex-1">
        {NAV_ITEMS.map(({ id, label, icon: Icon, badge }) => {
          const isActive = activeTab === id;
          return (
            <button
              key={id} title={label} aria-label={label}
              type="button"
              onClick={() => onSelectTab(id)}
              className={`relative flex items-center gap-2.5 rounded-md px-2.5 py-2 text-sm font-bold transition lg:rounded-none lg:px-4 lg:py-3 ${
                isActive
                  ? 'bg-[#363430] text-white lg:border-l-[3px] lg:border-[#81b64c]'
                  : 'text-[#bababa] hover:bg-[#312e2b] hover:text-white lg:border-l-[3px] lg:border-transparent'
              }`}
            >
              <Icon className={`h-4 w-4 sm:h-5 sm:w-5 shrink-0 ${isActive ? 'text-[#81b64c]' : ''}`} />
              <span className="hidden sm:inline">{label}</span>
              {badge && (
                <span className="hidden lg:inline ml-auto rounded bg-[#81b64c]/20 px-1.5 py-0.5 text-[9px] font-extrabold uppercase tracking-wider text-[#a3e635]">
                  {badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Footer Controls */}
      <div className="flex flex-row items-center gap-1 lg:flex-col lg:items-stretch lg:border-t lg:border-white/10 lg:pt-2">
        <button
          type="button"
          onClick={onToggleSound}
          className="flex items-center gap-2.5 rounded-md px-2.5 py-2 text-sm font-semibold text-[#bababa] hover:bg-[#312e2b] hover:text-white lg:rounded-none lg:px-4 lg:py-2.5"
          title={soundEnabled ? 'Mute sound' : 'Unmute sound'}
        >
          {soundEnabled ? <Volume2 className="h-4 w-4 text-[#81b64c]" /> : <VolumeX className="h-4 w-4 text-[#ef4444]" />}
          <span className="hidden lg:inline">{soundEnabled ? 'Sound On' : 'Muted'}</span>
        </button>

        <button
          type="button"
          onClick={onOpenSettings}
          className="flex items-center gap-2.5 rounded-md px-2.5 py-2 text-sm font-semibold text-[#bababa] hover:bg-[#312e2b] hover:text-white lg:rounded-none lg:px-4 lg:py-2.5"
          title="Settings"
        >
          <Settings className="h-4 w-4" />
          <span className="hidden lg:inline">Settings</span>
        </button>
      </div>
    </aside>
  );
}
