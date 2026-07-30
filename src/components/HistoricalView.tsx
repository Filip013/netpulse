import React, { useState, useEffect } from 'react';
import { Database, HardDrive, Calendar, PieChart, ArrowDownRight, ArrowUpRight } from 'lucide-react';
import type { HistoricalUsageRecord } from '../types';
import { fetchHistoricalSummary, formatBytes } from '../services/api';

export const HistoricalView: React.FC = () => {
  const [records, setRecords] = useState<HistoricalUsageRecord[]>([]);
  const [timeframe, setTimeframe] = useState<'today' | '7d' | '30d' | 'all'>('7d');

  useEffect(() => {
    fetchHistoricalSummary().then((data) => {
      setRecords(data);
    });
  }, [timeframe]);

  const totalDl = records.reduce((acc, r) => acc + r.total_download_bytes, 0);
  const totalUl = records.reduce((acc, r) => acc + r.total_upload_bytes, 0);
  const totalTransferred = totalDl + totalUl;
  const topApp = records.length > 0 ? records[0] : null;

  return (
    <div className="max-w-7xl mx-auto p-4 space-y-4">
      
      {/* Timeframe & Action Bar */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-[var(--text-primary)] flex items-center gap-2">
            <Database className="w-5 h-5 text-purple-500" />
            Historical Data Usage (SQLite)
          </h2>
          <p className="text-xs text-[var(--text-secondary)]">
            Aggregated bandwidth consumption breakdown stored in local SQLite database
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center p-1 bg-black/5 dark:bg-gray-900/80 rounded-xl border border-black/10 dark:border-white/10 text-xs">
            <Calendar className="w-3.5 h-3.5 ml-2 text-gray-400" />
            <button
              onClick={() => setTimeframe('today')}
              className={`px-2.5 py-1 rounded-lg font-medium transition-all ${
                timeframe === 'today' ? 'bg-purple-500/20 text-purple-600 dark:text-purple-300 border border-purple-500/30' : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              Today
            </button>
            <button
              onClick={() => setTimeframe('7d')}
              className={`px-2.5 py-1 rounded-lg font-medium transition-all ${
                timeframe === '7d' ? 'bg-purple-500/20 text-purple-600 dark:text-purple-300 border border-purple-500/30' : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              7 Days
            </button>
            <button
              onClick={() => setTimeframe('30d')}
              className={`px-2.5 py-1 rounded-lg font-medium transition-all ${
                timeframe === '30d' ? 'bg-purple-500/20 text-purple-600 dark:text-purple-300 border border-purple-500/30' : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              30 Days
            </button>
            <button
              onClick={() => setTimeframe('all')}
              className={`px-2.5 py-1 rounded-lg font-medium transition-all ${
                timeframe === 'all' ? 'bg-purple-500/20 text-purple-600 dark:text-purple-300 border border-purple-500/30' : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              All Time
            </button>
          </div>
        </div>
      </div>

      {/* Aggregate Stat Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="glass-panel p-3.5">
          <span className="text-[11px] font-semibold text-[var(--text-secondary)] uppercase tracking-wider block">Total Transferred</span>
          <div className="mt-1 text-xl font-bold font-mono text-purple-600 dark:text-purple-300">
            {formatBytes(totalTransferred)}
          </div>
          <div className="text-[10px] text-[var(--text-secondary)]">Download + Upload</div>
        </div>

        <div className="glass-panel p-3.5">
          <span className="text-[11px] font-semibold text-[var(--text-secondary)] uppercase tracking-wider flex items-center gap-1">
            <ArrowDownRight className="w-3.5 h-3.5 text-cyan-500" /> Downloaded
          </span>
          <div className="mt-1 text-xl font-bold font-mono text-cyan-600 dark:text-cyan-300">
            {formatBytes(totalDl)}
          </div>
          <div className="text-[10px] text-[var(--text-secondary)]">Incoming bytes</div>
        </div>

        <div className="glass-panel p-3.5">
          <span className="text-[11px] font-semibold text-[var(--text-secondary)] uppercase tracking-wider flex items-center gap-1">
            <ArrowUpRight className="w-3.5 h-3.5 text-purple-500" /> Uploaded
          </span>
          <div className="mt-1 text-xl font-bold font-mono text-purple-600 dark:text-purple-300">
            {formatBytes(totalUl)}
          </div>
          <div className="text-[10px] text-[var(--text-secondary)]">Outgoing bytes</div>
        </div>

        <div className="glass-panel p-3.5">
          <span className="text-[11px] font-semibold text-[var(--text-secondary)] uppercase tracking-wider block">Top Consumer</span>
          <div className="mt-1 text-lg font-bold text-[var(--text-primary)] truncate font-sans">
            {topApp ? topApp.app_name : 'N/A'}
          </div>
          <div className="text-[11px] font-mono text-cyan-600 dark:text-cyan-400">
            {topApp ? formatBytes(topApp.total_download_bytes + topApp.total_upload_bytes) : '0 B'}
          </div>
        </div>
      </div>

      {/* Top Application Breakdown Visual Bars */}
      <div className="glass-panel p-4 space-y-3">
        <div className="flex items-center gap-2">
          <PieChart className="w-4 h-4 text-purple-500" />
          <h3 className="text-xs font-semibold text-[var(--text-primary)] uppercase tracking-wider">
            Top Applications by Consumption
          </h3>
        </div>

        <div className="space-y-2.5">
          {records.slice(0, 5).map((rec) => {
            const appTotal = rec.total_download_bytes + rec.total_upload_bytes;
            const pct = totalTransferred > 0 ? (appTotal / totalTransferred) * 100 : 0;

            return (
              <div key={rec.id} className="space-y-1">
                <div className="flex justify-between text-xs">
                  <span className="font-semibold text-[var(--text-primary)] font-sans">{rec.app_name}</span>
                  <span className="font-mono text-purple-600 dark:text-purple-300">{formatBytes(appTotal)} ({pct.toFixed(1)}%)</span>
                </div>
                <div className="w-full h-2 bg-black/10 dark:bg-gray-900 rounded-full overflow-hidden border border-black/5 dark:border-white/5 flex">
                  <div
                    className="h-full bg-cyan-500 transition-all duration-500"
                    style={{ width: `${totalTransferred > 0 ? (rec.total_download_bytes / totalTransferred) * 100 : 0}%` }}
                    title={`Download: ${formatBytes(rec.total_download_bytes)}`}
                  />
                  <div
                    className="h-full bg-purple-500 transition-all duration-500"
                    style={{ width: `${totalTransferred > 0 ? (rec.total_upload_bytes / totalTransferred) * 100 : 0}%` }}
                    title={`Upload: ${formatBytes(rec.total_upload_bytes)}`}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Database History Table */}
      <div className="glass-panel p-4 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-semibold text-[var(--text-primary)] uppercase tracking-wider">
            App Usage Records ({records.length})
          </h3>
        </div>

        <div className="overflow-x-auto rounded-xl border border-black/5 dark:border-white/5">
          <table className="w-full text-left text-xs text-[var(--text-primary)]">
            <thead className="bg-black/5 dark:bg-gray-900/80 text-[11px] uppercase font-semibold text-[var(--text-secondary)] border-b border-black/10 dark:border-white/10">
              <tr>
                <th className="py-2.5 px-3">Application</th>
                <th className="py-2.5 px-3 text-right">Downloaded</th>
                <th className="py-2.5 px-3 text-right">Uploaded</th>
                <th className="py-2.5 px-3 text-right">Total Transferred</th>
                <th className="py-2.5 px-3 text-right">Last Active</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-black/5 dark:divide-white/5 font-sans">
              {records.map((rec) => {
                const total = rec.total_download_bytes + rec.total_upload_bytes;
                return (
                  <tr key={rec.id} className="hover:bg-black/[0.02] dark:hover:bg-white/[0.02]">
                    <td className="py-2.5 px-3 font-semibold text-[var(--text-primary)] flex items-center gap-2">
                      <HardDrive className="w-3.5 h-3.5 text-gray-400" />
                      <span className="text-[var(--text-primary)] font-medium">{rec.app_name}</span>
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono text-cyan-600 dark:text-cyan-300">
                      {formatBytes(rec.total_download_bytes)}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono text-purple-600 dark:text-purple-300">
                      {formatBytes(rec.total_upload_bytes)}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono font-bold text-[var(--text-primary)]">
                      {formatBytes(total)}
                    </td>
                    <td className="py-2.5 px-3 text-right text-[11px] text-[var(--text-secondary)] font-mono">
                      {new Date(rec.last_seen_timestamp * 1000).toLocaleTimeString()}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

    </div>
  );
};
