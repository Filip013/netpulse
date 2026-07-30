import React, { useState, useEffect, useRef } from 'react';
import { Database, HardDrive, Calendar, PieChart, ArrowDownRight, ArrowUpRight, Filter } from 'lucide-react';
import type { HistoricalUsageRecord } from '../types';
import { fetchHistoricalSummary, formatBytes } from '../services/api';

type TimeFrameMode = 'today' | '7d' | 'month' | '30d' | 'custom';

export const HistoricalView: React.FC = () => {
  const [records, setRecords] = useState<HistoricalUsageRecord[]>([]);

  // Persistent Timeframe selection (Default: 'today')
  const [timeframe, setTimeframe] = useState<TimeFrameMode>(() => {
    return (localStorage.getItem('netpulse_history_timeframe') as TimeFrameMode) || 'today';
  });

  const [startDate, setStartDate] = useState<string>('');
  const [endDate, setEndDate] = useState<string>('');

  // Resizable Column Widths State
  const [colWidths, setColWidths] = useState({
    app: 160,
    downloaded: 110,
    uploaded: 110,
    total: 100,
    lastActive: 90,
  });

  const resizingCol = useRef<string | null>(null);
  const startX = useRef<number>(0);
  const startWidth = useRef<number>(0);

  const handleMouseDown = (colKey: keyof typeof colWidths, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    resizingCol.current = colKey;
    startX.current = e.clientX;
    startWidth.current = colWidths[colKey];

    const handleMouseMove = (moveEvt: MouseEvent) => {
      if (!resizingCol.current) return;
      const delta = moveEvt.clientX - startX.current;
      const newW = Math.max(70, startWidth.current + delta);
      setColWidths((prev) => ({ ...prev, [resizingCol.current as keyof typeof colWidths]: newW }));
    };

    const handleMouseUp = () => {
      resizingCol.current = null;
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
    };

    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseup', handleMouseUp);
  };

  useEffect(() => {
    localStorage.setItem('netpulse_history_timeframe', timeframe);
  }, [timeframe]);

  useEffect(() => {
    fetchHistoricalSummary().then((data) => {
      setRecords(data);
    });
  }, [timeframe, startDate, endDate]);

  const filteredRecords = records.filter((r) => {
    const recordTime = r.last_seen_timestamp * 1000;
    const now = Date.now();

    if (timeframe === 'today') {
      const todayStart = new Date().setHours(0, 0, 0, 0);
      return recordTime >= todayStart;
    } else if (timeframe === '7d') {
      return recordTime >= now - 7 * 24 * 60 * 60 * 1000;
    } else if (timeframe === 'month') {
      const monthStart = new Date(new Date().getFullYear(), new Date().getMonth(), 1).getTime();
      return recordTime >= monthStart;
    } else if (timeframe === '30d') {
      return recordTime >= now - 30 * 24 * 60 * 60 * 1000;
    } else if (timeframe === 'custom') {
      const startMs = startDate ? new Date(startDate).getTime() : 0;
      const endMs = endDate ? new Date(endDate).setHours(23, 59, 59, 999) : Infinity;
      return recordTime >= startMs && recordTime <= endMs;
    }
    return true;
  });

  const totalDl = filteredRecords.reduce((acc, r) => acc + r.total_download_bytes, 0);
  const totalUl = filteredRecords.reduce((acc, r) => acc + r.total_upload_bytes, 0);
  const totalTransferred = totalDl + totalUl;
  const topApp = filteredRecords.length > 0 ? filteredRecords[0] : null;

  return (
    <div className="max-w-7xl mx-auto p-3.5 space-y-3 font-sans">
      
      {/* Timeframe & Action Bar */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-bold text-[var(--text-primary)] flex items-center gap-1.5">
            <Database className="w-4 h-4 text-purple-500" />
            Historical Usage (SQLite)
          </h2>
          <p className="text-[11px] text-[var(--text-secondary)]">
            Aggregated bandwidth consumption breakdown stored in local SQLite database
          </p>
        </div>

        {/* Timeframe Filter Buttons */}
        <div className="flex items-center gap-1 flex-wrap">
          <div className="flex items-center p-1 bg-black/5 dark:bg-gray-900/80 rounded-xl border border-black/10 dark:border-white/10 text-[11px]">
            <Calendar className="w-3.5 h-3.5 ml-1 text-gray-400 shrink-0" />
            <button
              onClick={() => setTimeframe('today')}
              className={`px-2 py-0.5 rounded-lg font-medium transition-all ${
                timeframe === 'today' ? 'bg-purple-500/20 text-purple-600 dark:text-purple-300 border border-purple-500/30 font-semibold' : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              Today
            </button>
            <button
              onClick={() => setTimeframe('7d')}
              className={`px-2 py-0.5 rounded-lg font-medium transition-all ${
                timeframe === '7d' ? 'bg-purple-500/20 text-purple-600 dark:text-purple-300 border border-purple-500/30 font-semibold' : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              7 Days
            </button>
            <button
              onClick={() => setTimeframe('month')}
              className={`px-2 py-0.5 rounded-lg font-medium transition-all ${
                timeframe === 'month' ? 'bg-purple-500/20 text-purple-600 dark:text-purple-300 border border-purple-500/30 font-semibold' : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              Current Month
            </button>
            <button
              onClick={() => setTimeframe('30d')}
              className={`px-2 py-0.5 rounded-lg font-medium transition-all ${
                timeframe === '30d' ? 'bg-purple-500/20 text-purple-600 dark:text-purple-300 border border-purple-500/30 font-semibold' : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              30 Days
            </button>
            <button
              onClick={() => setTimeframe('custom')}
              className={`px-2 py-0.5 rounded-lg font-medium transition-all ${
                timeframe === 'custom' ? 'bg-purple-500/20 text-purple-600 dark:text-purple-300 border border-purple-500/30 font-semibold' : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              Custom
            </button>
          </div>
        </div>
      </div>

      {/* Custom Date Range Picker inputs */}
      {timeframe === 'custom' && (
        <div className="flex items-center gap-2 p-2.5 rounded-xl bg-black/5 dark:bg-gray-900/60 border border-black/10 dark:border-white/10 text-xs">
          <Filter className="w-3.5 h-3.5 text-purple-500 shrink-0" />
          <span className="text-[var(--text-secondary)] font-medium">From:</span>
          <input
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            className="px-2 py-1 bg-black/5 dark:bg-gray-800 border border-black/10 dark:border-white/10 rounded-lg text-[var(--text-primary)] focus:outline-none"
          />
          <span className="text-[var(--text-secondary)] font-medium">To:</span>
          <input
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            className="px-2 py-1 bg-black/5 dark:bg-gray-800 border border-black/10 dark:border-white/10 rounded-lg text-[var(--text-primary)] focus:outline-none"
          />
        </div>
      )}

      {/* Aggregate Stat Cards: Downloaded -> Uploaded || Total Transferred -> Top Consumer */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        <div className="glass-panel p-3">
          <span className="text-[10px] font-semibold text-[var(--text-secondary)] uppercase tracking-wider flex items-center gap-1">
            <ArrowDownRight className="w-3 h-3 text-cyan-500" /> Downloaded
          </span>
          <div className="mt-0.5 text-lg font-bold font-mono text-cyan-600 dark:text-cyan-300">
            {formatBytes(totalDl)}
          </div>
        </div>

        <div className="glass-panel p-3">
          <span className="text-[10px] font-semibold text-[var(--text-secondary)] uppercase tracking-wider flex items-center gap-1">
            <ArrowUpRight className="w-3 h-3 text-purple-500" /> Uploaded
          </span>
          <div className="mt-0.5 text-lg font-bold font-mono text-purple-600 dark:text-purple-300">
            {formatBytes(totalUl)}
          </div>
        </div>

        <div className="glass-panel p-3">
          <span className="text-[10px] font-semibold text-[var(--text-secondary)] uppercase tracking-wider block">Total Transferred</span>
          <div className="mt-0.5 text-lg font-bold font-mono text-purple-600 dark:text-purple-300">
            {formatBytes(totalTransferred)}
          </div>
        </div>

        <div className="glass-panel p-3">
          <span className="text-[10px] font-semibold text-[var(--text-secondary)] uppercase tracking-wider block">Top Consumer</span>
          <div className="mt-0.5 text-sm font-bold text-[var(--text-primary)] truncate">
            {topApp ? topApp.app_name : 'N/A'}
          </div>
          <div className="text-[10px] font-mono text-cyan-600 dark:text-cyan-400">
            {topApp ? formatBytes(topApp.total_download_bytes + topApp.total_upload_bytes) : '0 B'}
          </div>
        </div>
      </div>

      {/* Top Application Breakdown Visual Bars */}
      <div className="glass-panel p-3.5 space-y-2">
        <div className="flex items-center gap-1.5">
          <PieChart className="w-3.5 h-3.5 text-purple-500" />
          <h3 className="text-[11px] font-semibold text-[var(--text-primary)] uppercase tracking-wider">
            Top Applications by Consumption
          </h3>
        </div>

        <div className="space-y-2">
          {filteredRecords.slice(0, 5).map((rec) => {
            const appTotal = rec.total_download_bytes + rec.total_upload_bytes;
            const pct = totalTransferred > 0 ? (appTotal / totalTransferred) * 100 : 0;

            return (
              <div key={rec.id} className="space-y-1">
                <div className="flex justify-between text-xs">
                  <span className="font-semibold text-[var(--text-primary)]">{rec.app_name}</span>
                  <span className="font-mono text-purple-600 dark:text-purple-300 text-[11px]">{formatBytes(appTotal)} ({pct.toFixed(1)}%)</span>
                </div>
                <div className="w-full h-1.5 bg-black/10 dark:bg-gray-900 rounded-full overflow-hidden border border-black/5 dark:border-white/5 flex">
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

      {/* Resizable Database History Table */}
      <div className="glass-panel p-3.5 space-y-2">
        <div className="flex items-center justify-between">
          <h3 className="text-[11px] font-semibold text-[var(--text-primary)] uppercase tracking-wider">
            App Usage Records ({filteredRecords.length})
          </h3>
        </div>

        <div className="overflow-x-auto rounded-xl border border-black/5 dark:border-white/5">
          <table className="w-full text-left text-xs text-[var(--text-primary)]">
            <thead className="bg-black/5 dark:bg-gray-900/80 text-[10px] uppercase font-semibold text-[var(--text-secondary)] border-b border-black/10 dark:border-white/10 select-none">
              <tr>
                <th 
                  style={{ width: `${colWidths.app}px` }}
                  className="py-2 px-2.5 relative group"
                >
                  Application
                  <div
                    onMouseDown={(e) => handleMouseDown('app', e)}
                    className="absolute right-0 top-0 bottom-0 w-2 cursor-col-resize hover:bg-purple-500/50 opacity-0 group-hover:opacity-100"
                  />
                </th>
                <th 
                  style={{ width: `${colWidths.downloaded}px` }}
                  className="py-2 px-2 text-right relative group"
                >
                  Downloaded
                  <div
                    onMouseDown={(e) => handleMouseDown('downloaded', e)}
                    className="absolute right-0 top-0 bottom-0 w-2 cursor-col-resize hover:bg-purple-500/50 opacity-0 group-hover:opacity-100"
                  />
                </th>
                <th 
                  style={{ width: `${colWidths.uploaded}px` }}
                  className="py-2 px-2 text-right relative group"
                >
                  Uploaded
                  <div
                    onMouseDown={(e) => handleMouseDown('uploaded', e)}
                    className="absolute right-0 top-0 bottom-0 w-2 cursor-col-resize hover:bg-purple-500/50 opacity-0 group-hover:opacity-100"
                  />
                </th>
                <th 
                  style={{ width: `${colWidths.total}px` }}
                  className="py-2 px-2 text-right relative group"
                >
                  Total Usage
                  <div
                    onMouseDown={(e) => handleMouseDown('total', e)}
                    className="absolute right-0 top-0 bottom-0 w-2 cursor-col-resize hover:bg-purple-500/50 opacity-0 group-hover:opacity-100"
                  />
                </th>
                <th 
                  style={{ width: `${colWidths.lastActive}px` }}
                  className="py-2 px-2.5 text-right relative group"
                >
                  Last Active
                  <div
                    onMouseDown={(e) => handleMouseDown('lastActive', e)}
                    className="absolute right-0 top-0 bottom-0 w-2 cursor-col-resize hover:bg-purple-500/50 opacity-0 group-hover:opacity-100"
                  />
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-black/5 dark:divide-white/5 font-sans">
              {filteredRecords.map((rec) => {
                const total = rec.total_download_bytes + rec.total_upload_bytes;
                return (
                  <tr key={rec.id} className="hover:bg-black/[0.02] dark:hover:bg-white/[0.02]">
                    <td style={{ width: `${colWidths.app}px` }} className="py-2 px-2.5 font-semibold text-[var(--text-primary)] flex items-center gap-1.5 overflow-hidden">
                      <HardDrive className="w-3.5 h-3.5 text-gray-400 shrink-0" />
                      <span className="text-[var(--text-primary)] font-medium truncate">{rec.app_name}</span>
                    </td>
                    <td style={{ width: `${colWidths.downloaded}px` }} className="py-2 px-2 text-right font-mono text-[11px] text-cyan-600 dark:text-cyan-300">
                      {formatBytes(rec.total_download_bytes)}
                    </td>
                    <td style={{ width: `${colWidths.uploaded}px` }} className="py-2 px-2 text-right font-mono text-[11px] text-purple-600 dark:text-purple-300">
                      {formatBytes(rec.total_upload_bytes)}
                    </td>
                    <td style={{ width: `${colWidths.total}px` }} className="py-2 px-2 text-right font-mono text-[11px] font-bold text-[var(--text-primary)]">
                      {formatBytes(total)}
                    </td>
                    <td style={{ width: `${colWidths.lastActive}px` }} className="py-2 px-2.5 text-right text-[10px] text-[var(--text-secondary)] font-mono">
                      {new Date(rec.last_seen_timestamp * 1000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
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
