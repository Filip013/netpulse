import React, { useState } from 'react';
import { Settings, Shield, Terminal, Bell, Copy, Check, Sun, Moon, Laptop } from 'lucide-react';
import type { ThemeMode } from '../types';

interface SettingsViewProps {
  theme: ThemeMode;
  setTheme: (t: ThemeMode) => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({ theme, setTheme }) => {
  const [copiedCapCmd, setCopiedCapCmd] = useState(false);
  const [refreshInterval, setRefreshInterval] = useState(1);
  const [dataCapLimit, setDataCapLimit] = useState(10);
  const [alertsEnabled, setAlertsEnabled] = useState(true);

  const capCommand = 'sudo setcap cap_net_raw,cap_net_admin+eip $(which bandwhich)';

  const handleCopyCap = () => {
    navigator.clipboard.writeText(capCommand);
    setCopiedCapCmd(true);
    setTimeout(() => setCopiedCapCmd(false), 2000);
  };

  return (
    <div className="max-w-4xl mx-auto p-6 space-y-6">
      <div className="flex items-center gap-3 border-b border-black/10 dark:border-white/10 pb-4">
        <div className="p-3 rounded-xl bg-black/5 dark:bg-gray-800 border border-black/10 dark:border-white/10 text-[var(--text-primary)]">
          <Settings className="w-6 h-6" />
        </div>
        <div>
          <h2 className="text-xl font-bold text-[var(--text-primary)]">NetPulse Settings & Permissions</h2>
          <p className="text-xs text-[var(--text-secondary)]">Configure visual theme, Linux capabilities, and bandwidth limits</p>
        </div>
      </div>

      {/* Theme Selection */}
      <div className="glass-panel p-6 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-base font-semibold text-[var(--text-primary)]">Appearance & Theme</h3>
            <p className="text-xs text-[var(--text-secondary)]">Choose dark, light, or auto-detect system theme preference</p>
          </div>

          <div className="flex items-center p-1 bg-black/5 dark:bg-gray-900 rounded-xl border border-black/10 dark:border-white/10 text-xs">
            <button
              onClick={() => setTheme('dark')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-medium transition-all ${
                theme === 'dark'
                  ? 'bg-purple-500/20 text-purple-600 dark:text-purple-300 border border-purple-500/30'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              <Moon className="w-3.5 h-3.5" />
              Dark
            </button>

            <button
              onClick={() => setTheme('light')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-medium transition-all ${
                theme === 'light'
                  ? 'bg-amber-500/20 text-amber-600 dark:text-amber-300 border border-amber-500/30'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              <Sun className="w-3.5 h-3.5" />
              Light
            </button>

            <button
              onClick={() => setTheme('system')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-medium transition-all ${
                theme === 'system'
                  ? 'bg-cyan-500/20 text-cyan-600 dark:text-cyan-300 border border-cyan-500/30'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              <Laptop className="w-3.5 h-3.5" />
              System Auto
            </button>
          </div>
        </div>
      </div>

      {/* Telemetry Privileges Setup */}
      <div className="glass-panel p-6 space-y-4">
        <div className="flex items-center gap-2">
          <Shield className="w-5 h-5 text-cyan-500" />
          <h3 className="text-base font-semibold text-[var(--text-primary)]">Bandwhich Privileged Telemetry Setup</h3>
        </div>
        <p className="text-sm text-[var(--text-secondary)]">
          `bandwhich` requires socket raw sniffing privileges (`CAP_NET_RAW` & `CAP_NET_ADMIN`) to attribute packets to PIDs accurately. 
          Granting capabilities allows `bandwhich` to run safely without requiring full root password every time.
        </p>

        <div className="p-4 rounded-xl bg-black/90 dark:bg-gray-950 border border-cyan-500/30 flex items-center justify-between gap-4 font-mono text-sm">
          <div className="flex items-center gap-2 text-cyan-300 overflow-x-auto">
            <Terminal className="w-4 h-4 text-cyan-400 shrink-0" />
            <span>{capCommand}</span>
          </div>
          <button
            onClick={handleCopyCap}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 hover:bg-cyan-500/30 text-xs font-sans transition-all shrink-0"
          >
            {copiedCapCmd ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
            {copiedCapCmd ? 'Copied' : 'Copy Command'}
          </button>
        </div>
      </div>

      {/* Refresh Interval */}
      <div className="glass-panel p-6 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-base font-semibold text-[var(--text-primary)]">Telemetry Refresh Rate</h3>
            <p className="text-xs text-[var(--text-secondary)]">How frequently live process network speeds are updated</p>
          </div>
          <span className="text-sm font-bold font-mono text-cyan-500 dark:text-cyan-400 px-3 py-1 rounded-lg bg-cyan-500/10 border border-cyan-500/20">
            {refreshInterval} Second{refreshInterval > 1 ? 's' : ''}
          </span>
        </div>

        <input
          type="range"
          min="1"
          max="5"
          step="1"
          value={refreshInterval}
          onChange={(e) => setRefreshInterval(parseInt(e.target.value))}
          className="w-full h-2 bg-black/10 dark:bg-gray-800 rounded-lg appearance-none cursor-pointer accent-cyan-500"
        />
        <div className="flex justify-between text-xs text-[var(--text-secondary)] font-mono">
          <span>1s (High Precision)</span>
          <span>3s (Balanced)</span>
          <span>5s (Low CPU)</span>
        </div>
      </div>

      {/* Data Limit Alert */}
      <div className="glass-panel p-6 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Bell className="w-5 h-5 text-purple-500" />
            <div>
              <h3 className="text-base font-semibold text-[var(--text-primary)]">Daily Application Usage Threshold Alert</h3>
              <p className="text-xs text-[var(--text-secondary)]">Receive system notification when an app transfers more than specified limit in 24 hours</p>
            </div>
          </div>
          <input
            type="checkbox"
            checked={alertsEnabled}
            onChange={(e) => setAlertsEnabled(e.target.checked)}
            className="w-5 h-5 accent-purple-500 cursor-pointer"
          />
        </div>

        {alertsEnabled && (
          <div className="pt-2 flex items-center gap-4">
            <span className="text-sm text-[var(--text-secondary)]">Alert threshold per app:</span>
            <div className="flex items-center gap-2">
              <input
                type="number"
                value={dataCapLimit}
                onChange={(e) => setDataCapLimit(Number(e.target.value))}
                className="w-24 px-3 py-1.5 bg-black/5 dark:bg-gray-900 border border-black/10 dark:border-white/10 rounded-xl text-sm font-mono text-[var(--text-primary)]"
              />
              <span className="text-sm font-semibold text-purple-500 dark:text-purple-300">GB / day</span>
            </div>
          </div>
        )}
      </div>

    </div>
  );
};
