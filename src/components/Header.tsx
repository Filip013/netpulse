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
      <div className="max-w-7xl mx-auto px-6 py-3 space-y-3">
        
        {/* ROW 1: Logo & Telemetry Engine (Left) + Session Data (Right) */}
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-gradient-to-tr from-cyan-500/20 to-purple-600/20 border border-cyan-500/30 text-cyan-500 dark:text-cyan-400 flex items-center justify-center shadow-[0_0_15px_rgba(0,242,254,0.15)] shrink-0">
              <Activity className="w-5 h-5 animate-pulse" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-lg font-bold tracking-tight text-[var(--text-primary)] font-sans flex items-center gap-1.5">
                  NetPulse
                  <span className="text-[11px] px-2 py-0.5 rounded-full bg-cyan-500/10 text-cyan-500 dark:text-cyan-400 border border-cyan-500/20 font-mono font-medium">
                    v0.1
                  </span>
                </h1>
              </div>
              <div className="flex items-center gap-2 text-xs text-[var(--text-secondary)]">
                <span className="pulse-dot" />
                <span>{summary?.engine_name || 'Monitoring Active'}</span>
                <span className="text-gray-400 dark:text-gray-600">•</span>
                <span className="text-emerald-500 dark:text-emerald-400 flex items-center gap-1 font-medium">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  {summary?.is_privileged ? 'Privileged' : 'Kernel Standard'}
                </span>
              </div>
            </div>
          </div>

          {/* Session Data Pill (Right) */}
          <div className="flex items-center gap-3 bg-black/5 dark:bg-gray-900/70 px-4 py-1.5 rounded-xl border border-black/10 dark:border-white/10 text-xs">
            <span className="text-[11px] text-[var(--text-secondary)] uppercase font-semibold">Session Total</span>
            <span className="font-mono tabular-nums text-[var(--text-primary)] font-semibold">
              ↓ {formatBytes(summary?.session_total_download || 0)} / ↑ {formatBytes(summary?.session_total_upload || 0)}
            </span>
          </div>
        </div>

        {/* ROW 2: Navigation Tabs (Left) + Padded Live Up & Down Speed Badges (Right) */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-1 border-t border-black/5 dark:border-white/5">
          {/* Nav Tabs */}
          <nav className="flex items-center p-1 bg-black/5 dark:bg-gray-900/80 rounded-xl border border-black/10 dark:border-white/10 w-full sm:w-auto">
            <button
              onClick={() => setActiveTab('live')}
              className={`flex items-center gap-2 px-4 py-1.5 rounded-lg text-sm font-medium transition-all ${
                activeTab === 'live'
                  ? 'bg-cyan-500/20 text-cyan-600 dark:text-cyan-300 border border-cyan-500/30 shadow-sm'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-black/5 dark:hover:bg-white/5'
              }`}
            >
              <Activity className="w-4 h-4" />
              Live Monitor
            </button>

            <button
              onClick={() => setActiveTab('history')}
              className={`flex items-center gap-2 px-4 py-1.5 rounded-lg text-sm font-medium transition-all ${
                activeTab === 'history'
                  ? 'bg-purple-500/20 text-purple-600 dark:text-purple-300 border border-purple-500/30 shadow-sm'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-black/5 dark:hover:bg-white/5'
              }`}
            >
              <BarChart3 className="w-4 h-4" />
              Historical Data
            </button>

            <button
              onClick={() => setActiveTab('settings')}
              className={`flex items-center gap-2 px-4 py-1.5 rounded-lg text-sm font-medium transition-all ${
                activeTab === 'settings'
                  ? 'bg-gray-200 dark:bg-gray-800 text-[var(--text-primary)] border border-gray-300 dark:border-gray-700'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-black/5 dark:hover:bg-white/5'
              }`}
            >
              <Settings className="w-4 h-4" />
              Settings
            </button>
          </nav>

          {/* Generously Padded Live Speed Rate Badges (Right) */}
          <div className="flex items-center gap-3">
            {/* Download Speed Badge */}
            <div className="flex items-center gap-2.5 px-3.5 py-1.5 rounded-xl badge-download w-44 shrink-0">
              <ArrowDownRight className="w-4 h-4 text-cyan-500 dark:text-cyan-400 shrink-0" />
              <div className="w-full">
                <span className="text-[9px] uppercase font-bold tracking-wider text-[var(--text-secondary)] block leading-none">
                  Download Speed
                </span>
                <span className="text-sm font-bold font-mono tabular-nums block tracking-tight truncate text-right">
                  {formatSpeed(summary?.total_download_speed || 0)}
                </span>
              </div>
            </div>

            {/* Upload Speed Badge */}
            <div className="flex items-center gap-2.5 px-3.5 py-1.5 rounded-xl badge-upload w-44 shrink-0">
              <ArrowUpRight className="w-4 h-4 text-purple-500 dark:text-purple-400 shrink-0" />
              <div className="w-full">
                <span className="text-[9px] uppercase font-bold tracking-wider text-[var(--text-secondary)] block leading-none">
                  Upload Speed
                </span>
                <span className="text-sm font-bold font-mono tabular-nums block tracking-tight truncate text-right">
                  {formatSpeed(summary?.total_upload_speed || 0)}
                </span>
              </div>
            </div>
          </div>
        </div>

      </div>
    </header>
  );
};
