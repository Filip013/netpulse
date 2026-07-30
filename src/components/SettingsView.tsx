import React, { useState } from 'react';
import { 
  ShieldCheck, Copy, Check, Sun, Moon, Monitor, 
  RotateCcw, Sliders, RefreshCw 
} from 'lucide-react';
import type { ThemeMode } from '../types';
import { clearHistory } from '../services/api';

interface SettingsViewProps {
  theme: ThemeMode;
  setTheme: (mode: ThemeMode) => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({ theme, setTheme }) => {
  const [copied, setCopied] = useState(false);
  const [refreshRate, setRefreshRate] = useState(1);
  const [clearing, setClearing] = useState(false);
  const [clearSuccess, setClearSuccess] = useState(false);

  const bandwhichCapCmd = 'sudo setcap cap_net_raw,cap_net_admin+eip $(which bandwhich)';

  const handleCopyCmd = () => {
    navigator.clipboard.writeText(bandwhichCapCmd);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleClearDatabase = async () => {
    if (window.confirm('Are you sure you want to clear all historical network usage data?')) {
      setClearing(true);
      await clearHistory();
      setClearing(false);
      setClearSuccess(true);
      setTimeout(() => setClearSuccess(false), 3000);
    }
  };

  return (
    <div className="max-w-4xl mx-auto p-3.5 space-y-3 font-sans">
      
      {/* Header */}
      <div>
        <h2 className="text-base font-bold text-[var(--text-primary)] flex items-center gap-1.5">
          <Sliders className="w-4 h-4 text-cyan-500" />
          Application Settings
        </h2>
        <p className="text-[11px] text-[var(--text-secondary)]">
          Configure telemetry preferences, system capabilities, themes, and database operations
        </p>
      </div>

      {/* Theme Preferences */}
      <div className="glass-panel p-3.5 space-y-2">
        <h3 className="text-xs font-bold text-[var(--text-primary)] uppercase tracking-wider">
          Appearance Theme
        </h3>
        <p className="text-[11px] text-[var(--text-secondary)]">
          Choose dark, light, or follow system theme mode
        </p>

        <div className="grid grid-cols-3 gap-2 pt-1">
          <button
            onClick={() => setTheme('dark')}
            className={`flex items-center justify-center gap-1.5 p-2.5 rounded-xl border text-xs font-semibold transition-all ${
              theme === 'dark'
                ? 'bg-cyan-500/20 text-cyan-600 dark:text-cyan-300 border-cyan-500/40 shadow-sm'
                : 'bg-black/5 dark:bg-gray-900/60 text-[var(--text-secondary)] border-black/5 dark:border-white/5 hover:text-[var(--text-primary)]'
            }`}
          >
            <Moon className="w-3.5 h-3.5 text-cyan-400" />
            Dark Mode
          </button>

          <button
            onClick={() => setTheme('light')}
            className={`flex items-center justify-center gap-1.5 p-2.5 rounded-xl border text-xs font-semibold transition-all ${
              theme === 'light'
                ? 'bg-purple-500/20 text-purple-600 dark:text-purple-300 border-purple-500/40 shadow-sm'
                : 'bg-black/5 dark:bg-gray-900/60 text-[var(--text-secondary)] border-black/5 dark:border-white/5 hover:text-[var(--text-primary)]'
            }`}
          >
            <Sun className="w-3.5 h-3.5 text-amber-500" />
            Light Mode
          </button>

          <button
            onClick={() => setTheme('system')}
            className={`flex items-center justify-center gap-1.5 p-2.5 rounded-xl border text-xs font-semibold transition-all ${
              theme === 'system'
                ? 'bg-emerald-500/20 text-emerald-600 dark:text-emerald-300 border-emerald-500/40 shadow-sm'
                : 'bg-black/5 dark:bg-gray-900/60 text-[var(--text-secondary)] border-black/5 dark:border-white/5 hover:text-[var(--text-primary)]'
            }`}
          >
            <Monitor className="w-3.5 h-3.5 text-emerald-500" />
            Auto System
          </button>
        </div>
      </div>

      {/* Privileged Telemetry Setup Card with Copy Button positioned neatly above */}
      <div className="glass-panel p-3.5 space-y-2">
        <div className="flex items-center gap-1.5">
          <ShieldCheck className="w-4 h-4 text-cyan-500 shrink-0" />
          <h3 className="text-xs font-bold text-[var(--text-primary)] uppercase tracking-wider">
            Privileged Telemetry Capabilities Setup
          </h3>
        </div>

        <p className="text-[11px] text-[var(--text-secondary)] leading-relaxed">
          Granting Linux capabilities allows socket sniffer telemetry (`CAP_NET_RAW` & `CAP_NET_ADMIN`) to run safely without requiring root password prompts.
        </p>

        <div className="p-3 bg-gray-950 rounded-xl border border-gray-800 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[10px] uppercase font-bold text-gray-400">Terminal Command:</span>
            <button
              onClick={handleCopyCmd}
              className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-cyan-500/20 hover:bg-cyan-500/30 text-cyan-300 text-xs font-medium border border-cyan-500/30 transition-all shrink-0"
            >
              {copied ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
              {copied ? 'Copied!' : 'Copy Command'}
            </button>
          </div>
          <code className="text-cyan-400 font-mono text-[11px] block break-all leading-tight">
            {bandwhichCapCmd}
          </code>
        </div>
      </div>

      {/* Refresh Rate Slider */}
      <div className="glass-panel p-3.5 space-y-2">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-xs font-bold text-[var(--text-primary)] uppercase tracking-wider">
              Telemetry Sampling Frequency
            </h3>
            <p className="text-[11px] text-[var(--text-secondary)]">How frequently process network speeds update</p>
          </div>
          <span className="px-2.5 py-0.5 rounded-full bg-cyan-500/10 text-cyan-500 border border-cyan-500/20 font-mono font-bold text-xs">
            {refreshRate} Second{refreshRate > 1 ? 's' : ''}
          </span>
        </div>

        <input
          type="range"
          min="1"
          max="5"
          step="1"
          value={refreshRate}
          onChange={(e) => setRefreshRate(Number(e.target.value))}
          className="w-full accent-cyan-500 cursor-pointer"
        />
        <div className="flex justify-between text-[10px] font-mono text-[var(--text-secondary)]">
          <span>1s (High Precision)</span>
          <span>3s (Balanced)</span>
          <span>5s (Low CPU)</span>
        </div>
      </div>

      {/* Clear Database Actions */}
      <div className="glass-panel p-3.5 space-y-2 border-red-500/20">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-xs font-bold text-red-500 dark:text-red-400 uppercase tracking-wider">
              Clear SQLite Data History
            </h3>
            <p className="text-[11px] text-[var(--text-secondary)]">Delete stored process usage records from SQLite database</p>
          </div>
          <button
            onClick={handleClearDatabase}
            disabled={clearing}
            className="flex items-center gap-1 px-3 py-1.5 bg-red-500/20 hover:bg-red-500/30 text-red-600 dark:text-red-300 rounded-xl text-xs font-medium border border-red-500/30 transition-all shrink-0"
          >
            {clearing ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <RotateCcw className="w-3.5 h-3.5" />}
            {clearSuccess ? 'Cleared!' : 'Clear Database'}
          </button>
        </div>
      </div>

    </div>
  );
};
