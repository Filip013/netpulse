import React from 'react';
import { Activity, BarChart3, Settings, ShieldCheck, ArrowDownRight, ArrowUpRight } from 'lucide-react';
import type { ActiveTab, SystemNetworkSummary, ThemeMode } from '../types';
import { formatSpeed, formatBytes } from '../services/api';

interface HeaderProps {
  activeTab: ActiveTab;
  setActiveTab: (tab: ActiveTab) => void;
  summary: SystemNetworkSummary | null;
  theme?: ThemeMode;
  setTheme?: (t: ThemeMode) => void;
}

export const Header: React.FC<HeaderProps> = ({ activeTab, setActiveTab, summary }) => {
  return (
    <header className="w-full border-b border-[var(--border-color)] bg-[var(--bg-card)] backdrop-blur-md sticky top-0 z-50 transition-colors duration-250">
      <div className="max-w-7xl mx-auto px-4 py-2.5 space-y-2.5">
        
        {/* LINE 1: Title, Engine Pill (Left) + Session Data Pill (Right) */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="p-1.5 rounded-xl bg-gradient-to-tr from-cyan-500/20 to-purple-600/20 border border-cyan-500/30 text-cyan-500 dark:text-cyan-400 flex items-center justify-center shrink-0">
              <Activity className="w-4 h-4 animate-pulse" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <h1 className="text-base font-bold tracking-tight text-[var(--text-primary)] font-sans flex items-center gap-1">
                  NetPulse
                  <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-cyan-500/10 text-cyan-500 dark:text-cyan-400 border border-cyan-500/20 font-mono font-medium">
                    v0.1
                  </span>
                </h1>
              </div>
              <div className="flex items-center gap-1 text-[11px] text-[var(--text-secondary)]">
                <span className="pulse-dot" />
                <span className="truncate max-w-[130px] sm:max-w-none">{summary?.engine_name || 'Monitoring Active'}</span>
                <span className="text-emerald-500 dark:text-emerald-400 flex items-center gap-0.5 font-medium shrink-0">
                  <ShieldCheck className="w-3 h-3" />
                  {summary?.is_privileged ? 'Privileged' : 'Kernel'}
                </span>
              </div>
            </div>
          </div>

          {/* Session Total Data Pill */}
          <div className="flex items-center gap-1.5 bg-black/5 dark:bg-gray-900/70 px-2.5 py-1 rounded-xl border border-black/10 dark:border-white/10 text-[11px] shrink-0">
            <span className="text-[9px] text-[var(--text-secondary)] uppercase font-semibold block leading-tight">Session</span>
            <span className="font-mono tabular-nums text-[var(--text-primary)] font-semibold text-[11px]">
              ↓ {formatBytes(summary?.session_total_download || 0)} / ↑ {formatBytes(summary?.session_total_upload || 0)}
            </span>
          </div>
        </div>

        {/* LINE 2: Download & Upload Speed Badges Stacked Side-by-Side (ABOVE Navigation Bar) */}
        <div className="grid grid-cols-2 gap-2 w-full pt-0.5">
          {/* Download Speed Badge */}
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl badge-download w-full">
            <ArrowDownRight className="w-4 h-4 text-cyan-500 dark:text-cyan-400 shrink-0" />
            <div className="w-full min-w-0">
              <span className="text-[9px] uppercase font-bold tracking-wider text-[var(--text-secondary)] block leading-none truncate">
                Download Speed
              </span>
              <span className="text-xs font-bold font-mono tabular-nums block tracking-tight truncate text-right">
                {formatSpeed(summary?.total_download_speed || 0)}
              </span>
            </div>
          </div>

          {/* Upload Speed Badge */}
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl badge-upload w-full">
            <ArrowUpRight className="w-4 h-4 text-purple-500 dark:text-purple-400 shrink-0" />
            <div className="w-full min-w-0">
              <span className="text-[9px] uppercase font-bold tracking-wider text-[var(--text-secondary)] block leading-none truncate">
                Upload Speed
              </span>
              <span className="text-xs font-bold font-mono tabular-nums block tracking-tight truncate text-right">
                {formatSpeed(summary?.total_upload_speed || 0)}
              </span>
            </div>
          </div>
        </div>

        {/* LINE 3: Navigation Bar with Harmonious Settings Glow Selection */}
        <nav className="flex items-center p-1 bg-black/5 dark:bg-gray-900/80 rounded-xl border border-black/10 dark:border-white/10 w-full justify-between">
          <button
            onClick={() => setActiveTab('live')}
            className={`flex-1 flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
              activeTab === 'live'
                ? 'bg-cyan-500/20 text-cyan-600 dark:text-cyan-300 border border-cyan-500/30 shadow-sm font-semibold'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-black/5 dark:hover:bg-white/5'
            }`}
          >
            <Activity className="w-3.5 h-3.5" />
            Live Monitor
          </button>

          <button
            onClick={() => setActiveTab('history')}
            className={`flex-1 flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
              activeTab === 'history'
                ? 'bg-purple-500/20 text-purple-600 dark:text-purple-300 border border-purple-500/30 shadow-sm font-semibold'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-black/5 dark:hover:bg-white/5'
            }`}
          >
            <BarChart3 className="w-3.5 h-3.5" />
            Historical Data
          </button>

          <button
            onClick={() => setActiveTab('settings')}
            className={`flex-1 flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
              activeTab === 'settings'
                ? 'bg-amber-500/20 text-amber-600 dark:text-amber-300 border border-amber-500/30 shadow-sm font-semibold'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-black/5 dark:hover:bg-white/5'
            }`}
          >
            <Settings className="w-3.5 h-3.5" />
            Settings
          </button>
        </nav>

      </div>
    </header>
  );
};
