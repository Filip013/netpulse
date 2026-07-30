import { useState, useEffect } from 'react';
import type { ActiveTab, SystemNetworkSummary, ThemeMode } from './types';
import { fetchNetworkSummary } from './services/api';
import { Header } from './components/Header';
import { LiveMonitor } from './components/LiveMonitor';
import { HistoricalView } from './components/HistoricalView';
import { SettingsView } from './components/SettingsView';

export function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('live');
  const [summary, setSummary] = useState<SystemNetworkSummary | null>(null);

  // Theme Manager ('system' | 'dark' | 'light')
  const [theme, setTheme] = useState<ThemeMode>('system');

  // Disable Right-Click Context Menu (Back, Forward, Reload) globally
  useEffect(() => {
    const handleContextMenu = (e: MouseEvent) => {
      e.preventDefault();
    };
    document.addEventListener('contextmenu', handleContextMenu);
    return () => document.removeEventListener('contextmenu', handleContextMenu);
  }, []);

  useEffect(() => {
    const root = document.documentElement;

    const applyTheme = () => {
      let isDark = true;
      if (theme === 'system') {
        isDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
      } else {
        isDark = theme === 'dark';
      }

      if (isDark) {
        root.setAttribute('data-theme', 'dark');
        root.classList.add('dark');
      } else {
        root.setAttribute('data-theme', 'light');
        root.classList.remove('dark');
      }
    };

    applyTheme();

    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    const handleChange = () => {
      if (theme === 'system') applyTheme();
    };

    mediaQuery.addEventListener('change', handleChange);
    return () => mediaQuery.removeEventListener('change', handleChange);
  }, [theme]);

  useEffect(() => {
    let isMounted = true;
    const poll = async () => {
      try {
        const data = await fetchNetworkSummary();
        if (isMounted) setSummary(data);
      } catch (e) {
        console.error('Failed fetching network summary', e);
      }
    };

    poll();
    const interval = setInterval(poll, 1000);
    return () => {
      isMounted = false;
      clearInterval(interval);
    };
  }, []);

  return (
    <div className="min-h-screen bg-[var(--bg-dark)] text-[var(--text-primary)] font-sans selection:bg-cyan-500/30 transition-colors duration-250">
      <Header 
        activeTab={activeTab} 
        setActiveTab={setActiveTab} 
        summary={summary} 
        theme={theme}
        setTheme={setTheme}
      />

      <main className="pb-12">
        {activeTab === 'live' && <LiveMonitor summary={summary} />}
        {activeTab === 'history' && <HistoricalView />}
        {activeTab === 'settings' && <SettingsView theme={theme} setTheme={setTheme} />}
      </main>

      <footer className="w-full py-3 text-center text-[11px] text-[var(--text-secondary)] border-t border-black/5 dark:border-white/5 font-mono">
        NetPulse • Linux Process Bandwidth & Data Usage Monitor • Vibe coded with Antigravity AI
      </footer>
    </div>
  );
}

export default App;
