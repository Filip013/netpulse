import React, { useState, useEffect, useRef } from 'react';
import { 
  Activity, ArrowDownRight, ArrowUpRight, Cpu, Network, Search, Filter, 
  Globe, MessageSquare, Gamepad2, FileDown, Disc, Terminal, Info, X,
  ArrowUp, ArrowDown, ArrowUpDown, Layers, ChevronRight, ChevronDown, Settings2
} from 'lucide-react';
import type { SystemNetworkSummary, ProcessNetworkStats, SortField, SortDirection } from '../types';
import { formatSpeed, formatBytes, groupProcesses } from '../services/api';

interface LiveMonitorProps {
  summary: SystemNetworkSummary | null;
}

export const LiveMonitor: React.FC<LiveMonitorProps> = ({ summary }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [selectedProcess, setSelectedProcess] = useState<ProcessNetworkStats | null>(null);

  // Grouping, Column Visibility & Sorting State
  const [isGrouped, setIsGrouped] = useState(true);
  const [showColumnMenu, setShowColumnMenu] = useState(false);
  const [visibleColumns, setVisibleColumns] = useState({
    pid: false,
    sockets: false,
    speed: true,
    totalUsage: true,
  });

  const [expandedApp, setExpandedApp] = useState<string | null>(null);
  const [sortField, setSortField] = useState<SortField>('download_speed_bps');
  const [sortDirection, setSortDirection] = useState<SortDirection>('desc');

  const [speedHistory, setSpeedHistory] = useState<{ dl: number; ul: number }[]>([]);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (summary) {
      setSpeedHistory((prev) => {
        const next = [...prev, { dl: summary.total_download_speed, ul: summary.total_upload_speed }];
        return next.slice(-35);
      });
    }
  }, [summary]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const width = canvas.width;
    const height = canvas.height;
    ctx.clearRect(0, 0, width, height);

    const isLightMode = document.documentElement.getAttribute('data-theme') === 'light';

    ctx.strokeStyle = isLightMode ? 'rgba(0, 0, 0, 0.04)' : 'rgba(255, 255, 255, 0.04)';
    ctx.lineWidth = 1;
    for (let y = 20; y < height; y += 30) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
      ctx.stroke();
    }

    if (speedHistory.length < 2) return;

    const maxSpeed = Math.max(
      ...speedHistory.map((s) => Math.max(s.dl, s.ul)),
      100000
    );

    const stepX = width / (speedHistory.length - 1);

    const dlColor = isLightMode ? '#0284C7' : '#00F2FE';
    const dlGradStart = isLightMode ? 'rgba(2, 132, 199, 0.18)' : 'rgba(0, 242, 254, 0.25)';

    ctx.beginPath();
    ctx.strokeStyle = dlColor;
    ctx.lineWidth = 2.5;
    speedHistory.forEach((pt, i) => {
      const x = i * stepX;
      const y = height - (pt.dl / maxSpeed) * (height - 15) - 5;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.stroke();

    const gradDl = ctx.createLinearGradient(0, 0, 0, height);
    gradDl.addColorStop(0, dlGradStart);
    gradDl.addColorStop(1, 'rgba(0, 242, 254, 0.0)');
    ctx.lineTo(width, height);
    ctx.lineTo(0, height);
    ctx.fillStyle = gradDl;
    ctx.fill();

    const ulColor = isLightMode ? '#7C3AED' : '#A855F7';

    ctx.beginPath();
    ctx.strokeStyle = ulColor;
    ctx.lineWidth = 2.5;
    speedHistory.forEach((pt, i) => {
      const x = i * stepX;
      const y = height - (pt.ul / maxSpeed) * (height - 15) - 5;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.stroke();
  }, [speedHistory]);

  const categories = ['All', 'Web Browser', 'Communication', 'Media', 'Gaming', 'File Transfer', 'System / Utility'];

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortDirection('desc');
    }
  };

  const getSortIcon = (field: SortField) => {
    if (sortField !== field) return <ArrowUpDown className="w-3 h-3 text-gray-400 opacity-60 inline ml-1" />;
    return sortDirection === 'desc' ? (
      <ArrowDown className="w-3.5 h-3.5 text-cyan-500 inline ml-1" />
    ) : (
      <ArrowUp className="w-3.5 h-3.5 text-cyan-500 inline ml-1" />
    );
  };

  const rawProcs = summary?.processes || [];
  const processedList = isGrouped ? groupProcesses(rawProcs) : rawProcs;

  const filteredProcesses = processedList
    .filter((proc) => {
      const matchesSearch = proc.name.toLowerCase().includes(searchTerm.toLowerCase()) || proc.pid.toString().includes(searchTerm);
      const matchesCat = categoryFilter === 'All' || proc.category === categoryFilter;
      return matchesSearch && matchesCat;
    })
    .sort((a, b) => {
      let mult = sortDirection === 'desc' ? -1 : 1;
      if (sortField === 'name') {
        return mult * a.name.localeCompare(b.name);
      } else if (sortField === 'pid') {
        return mult * (a.pid - b.pid);
      } else if (sortField === 'active_connections') {
        return mult * (a.active_connections - b.active_connections);
      } else if (sortField === 'download_speed_bps') {
        return mult * (a.download_speed_bps - b.download_speed_bps);
      } else if (sortField === 'upload_speed_bps') {
        return mult * (a.upload_speed_bps - b.upload_speed_bps);
      } else if (sortField === 'total_downloaded') {
        return mult * (a.total_downloaded - b.total_downloaded);
      } else if (sortField === 'total_uploaded') {
        return mult * (a.total_uploaded - b.total_uploaded);
      } else if (sortField === 'total_combined') {
        const totalA = a.total_downloaded + a.total_uploaded;
        const totalB = b.total_downloaded + b.total_uploaded;
        return mult * (totalA - totalB);
      }
      return 0;
    });

  const getCategoryIcon = (category: string) => {
    switch (category) {
      case 'Web Browser': return <Globe className="w-3.5 h-3.5 text-cyan-500" />;
      case 'Communication': return <MessageSquare className="w-3.5 h-3.5 text-purple-500" />;
      case 'Gaming': return <Gamepad2 className="w-3.5 h-3.5 text-emerald-500" />;
      case 'File Transfer': return <FileDown className="w-3.5 h-3.5 text-amber-500" />;
      case 'Media': return <Disc className="w-3.5 h-3.5 text-rose-500" />;
      default: return <Terminal className="w-3.5 h-3.5 text-gray-500" />;
    }
  };

  return (
    <div className="max-w-7xl mx-auto p-4 space-y-4">
      
      {/* Metric Cards Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="glass-panel p-3.5 relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-[var(--text-secondary)] uppercase tracking-wider">Download</span>
            <div className="p-1.5 rounded-lg bg-cyan-500/10 text-cyan-500 border border-cyan-500/20">
              <ArrowDownRight className="w-3.5 h-3.5" />
            </div>
          </div>
          <div className="mt-2">
            <span className="text-xl font-bold font-mono tabular-nums text-cyan-600 dark:text-cyan-300 block tracking-tight">
              {formatSpeed(summary?.total_download_speed || 0)}
            </span>
          </div>
        </div>

        <div className="glass-panel p-3.5 relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-[var(--text-secondary)] uppercase tracking-wider">Upload</span>
            <div className="p-1.5 rounded-lg bg-purple-500/10 text-purple-500 border border-purple-500/20">
              <ArrowUpRight className="w-3.5 h-3.5" />
            </div>
          </div>
          <div className="mt-2">
            <span className="text-xl font-bold font-mono tabular-nums text-purple-600 dark:text-purple-300 block tracking-tight">
              {formatSpeed(summary?.total_upload_speed || 0)}
            </span>
          </div>
        </div>

        <div className="glass-panel p-3.5 relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-[var(--text-secondary)] uppercase tracking-wider">Active Apps</span>
            <div className="p-1.5 rounded-lg bg-emerald-500/10 text-emerald-500 border border-emerald-500/20">
              <Cpu className="w-3.5 h-3.5" />
            </div>
          </div>
          <div className="mt-2">
            <span className="text-xl font-bold font-mono text-emerald-600 dark:text-emerald-300">
              {summary?.active_process_count || 0}
            </span>
          </div>
        </div>

        <div className="glass-panel p-3.5 relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-[var(--text-secondary)] uppercase tracking-wider">Engine</span>
            <div className="p-1.5 rounded-lg bg-amber-500/10 text-amber-500 border border-amber-500/20">
              <Network className="w-3.5 h-3.5" />
            </div>
          </div>
          <div className="mt-2">
            <span className="text-xs font-semibold text-[var(--text-primary)] block truncate">
              {summary?.engine_name || 'Bandwhich Telemetry'}
            </span>
          </div>
        </div>
      </div>

      {/* Real-time Throughput Chart */}
      <div className="glass-panel p-3.5 space-y-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            <Activity className="w-4 h-4 text-cyan-500" />
            <h3 className="text-xs font-semibold text-[var(--text-primary)] uppercase tracking-wider">
              Real-Time Bandwidth (35s)
            </h3>
          </div>
          <div className="flex items-center gap-3 text-[11px] font-mono">
            <span className="flex items-center gap-1 text-cyan-600 dark:text-cyan-400 font-medium">
              <span className="w-2 h-2 rounded-full bg-cyan-500 inline-block" /> Down
            </span>
            <span className="flex items-center gap-1 text-purple-600 dark:text-purple-400 font-medium">
              <span className="w-2 h-2 rounded-full bg-purple-500 inline-block" /> Up
            </span>
          </div>
        </div>
        <div className="w-full h-28 bg-black/5 dark:bg-gray-950/60 rounded-xl p-1.5 border border-black/5 dark:border-white/5 relative">
          <canvas ref={canvasRef} width={800} height={100} className="w-full h-full block" />
        </div>
      </div>

      {/* Process Bandwidth Table Section */}
      <div className="glass-panel p-4 space-y-3">
        {/* Controls Row: Search, Category Filters, Grouping & Custom Column Picker */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
            <div className="relative flex-1 sm:w-52">
              <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                placeholder="Search..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-8 pr-3 py-1.5 bg-black/5 dark:bg-gray-900/80 border border-black/10 dark:border-white/10 rounded-xl text-xs text-[var(--text-primary)] placeholder-gray-500 focus:outline-none focus:border-cyan-500/50"
              />
            </div>

            {/* Grouping Toggle */}
            <button
              onClick={() => setIsGrouped(!isGrouped)}
              title="Group multiple sub-processes under single application"
              className={`flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-semibold border transition-all shrink-0 ${
                isGrouped
                  ? 'bg-cyan-500/20 text-cyan-600 dark:text-cyan-300 border-cyan-500/30'
                  : 'bg-black/5 dark:bg-gray-900/60 text-[var(--text-secondary)] border-black/10 dark:border-white/10'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              {isGrouped ? 'Grouped' : 'Single PIDs'}
            </button>

            {/* Column Visibility Menu Button */}
            <div className="relative">
              <button
                onClick={() => setShowColumnMenu(!showColumnMenu)}
                className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-semibold bg-black/5 dark:bg-gray-900/60 border border-black/10 dark:border-white/10 text-[var(--text-secondary)] hover:text-[var(--text-primary)] shrink-0"
              >
                <Settings2 className="w-3.5 h-3.5" />
                Columns
              </button>

              {/* Columns Selector Dropdown Popup */}
              {showColumnMenu && (
                <div className="absolute right-0 mt-2 w-48 p-2 rounded-xl bg-white dark:bg-gray-900 border border-black/10 dark:border-white/10 shadow-xl z-30 text-xs space-y-1 font-sans">
                  <div className="text-[10px] font-bold uppercase text-[var(--text-secondary)] px-2 py-1 border-b border-black/5 dark:border-white/5">
                    Toggle Table Columns
                  </div>
                  <label className="flex items-center gap-2 px-2 py-1 rounded hover:bg-black/5 dark:hover:bg-white/5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={visibleColumns.pid}
                      onChange={(e) => setVisibleColumns({ ...visibleColumns, pid: e.target.checked })}
                      className="accent-cyan-500"
                    />
                    PID
                  </label>
                  <label className="flex items-center gap-2 px-2 py-1 rounded hover:bg-black/5 dark:hover:bg-white/5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={visibleColumns.sockets}
                      onChange={(e) => setVisibleColumns({ ...visibleColumns, sockets: e.target.checked })}
                      className="accent-cyan-500"
                    />
                    Sockets Count
                  </label>
                  <label className="flex items-center gap-2 px-2 py-1 rounded hover:bg-black/5 dark:hover:bg-white/5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={visibleColumns.speed}
                      onChange={(e) => setVisibleColumns({ ...visibleColumns, speed: e.target.checked })}
                      className="accent-cyan-500"
                    />
                    Live Speed Rates
                  </label>
                  <label className="flex items-center gap-2 px-2 py-1 rounded hover:bg-black/5 dark:hover:bg-white/5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={visibleColumns.totalUsage}
                      onChange={(e) => setVisibleColumns({ ...visibleColumns, totalUsage: e.target.checked })}
                      className="accent-cyan-500"
                    />
                    Total Transferred
                  </label>
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto w-full sm:w-auto pb-1 sm:pb-0">
            <Filter className="w-3.5 h-3.5 text-gray-400 shrink-0" />
            {categories.map((cat) => (
              <button
                key={cat}
                onClick={() => setCategoryFilter(cat)}
                className={`px-2 py-1 rounded-lg text-[11px] font-medium whitespace-nowrap transition-all ${
                  categoryFilter === cat
                    ? 'bg-cyan-500/20 text-cyan-600 dark:text-cyan-300 border border-cyan-500/30'
                    : 'bg-black/5 dark:bg-gray-900/60 text-[var(--text-secondary)] border border-black/5 dark:border-white/5 hover:text-[var(--text-primary)]'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {/* Compact Process Table */}
        <div className="overflow-x-auto rounded-xl border border-black/5 dark:border-white/5">
          <table className="w-full text-left text-xs text-[var(--text-primary)]">
            <thead className="bg-black/5 dark:bg-gray-900/80 text-[11px] uppercase font-semibold text-[var(--text-secondary)] border-b border-black/10 dark:border-white/10 select-none">
              <tr>
                <th 
                  onClick={() => handleSort('name')}
                  className="py-2.5 px-3 cursor-pointer hover:text-[var(--text-primary)] transition-colors"
                >
                  Application {getSortIcon('name')}
                </th>

                {visibleColumns.pid && (
                  <th 
                    onClick={() => handleSort('pid')}
                    className="py-2.5 px-3 cursor-pointer hover:text-[var(--text-primary)] transition-colors"
                  >
                    PID {getSortIcon('pid')}
                  </th>
                )}

                {visibleColumns.sockets && (
                  <th 
                    onClick={() => handleSort('active_connections')}
                    className="py-2.5 px-3 cursor-pointer hover:text-[var(--text-primary)] transition-colors"
                  >
                    Sockets {getSortIcon('active_connections')}
                  </th>
                )}

                {visibleColumns.speed && (
                  <th 
                    onClick={() => handleSort('download_speed_bps')}
                    className="py-2.5 px-3 text-right cursor-pointer hover:text-[var(--text-primary)] transition-colors min-w-[130px]"
                  >
                    Download {getSortIcon('download_speed_bps')}
                  </th>
                )}

                {visibleColumns.speed && (
                  <th 
                    onClick={() => handleSort('upload_speed_bps')}
                    className="py-2.5 px-3 text-right cursor-pointer hover:text-[var(--text-primary)] transition-colors min-w-[130px]"
                  >
                    Upload {getSortIcon('upload_speed_bps')}
                  </th>
                )}

                {/* Compact Combined Total Column */}
                {visibleColumns.totalUsage && (
                  <th 
                    onClick={() => handleSort('total_combined')}
                    className="py-2.5 px-3 text-right cursor-pointer hover:text-[var(--text-primary)] transition-colors min-w-[110px]"
                  >
                    Total Usage {getSortIcon('total_combined')}
                  </th>
                )}

                <th className="py-2.5 px-2 text-center">Info</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-black/5 dark:divide-white/5 font-sans">
              {filteredProcesses.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-6 text-center text-[var(--text-muted)]">
                    No active processes matching filter
                  </td>
                </tr>
              ) : (
                filteredProcesses.map((proc) => {
                  const maxDisplaySpeed = 2000000;
                  const dlPct = Math.min((proc.download_speed_bps / maxDisplaySpeed) * 100, 100);
                  const ulPct = Math.min((proc.upload_speed_bps / maxDisplaySpeed) * 100, 100);
                  const isExpanded = expandedApp === proc.name;

                  return (
                    <React.Fragment key={proc.name + proc.pid}>
                      <tr
                        onClick={() => {
                          if (isGrouped && proc.process_count && proc.process_count > 1) {
                            setExpandedApp(isExpanded ? null : proc.name);
                          } else {
                            setSelectedProcess(proc);
                          }
                        }}
                        className="hover:bg-black/[0.02] dark:hover:bg-white/[0.03] transition-colors cursor-pointer group"
                      >
                        {/* Application Column: Process name + Sub-processes count directly underneath */}
                        <td className="py-2.5 px-3 font-semibold text-[var(--text-primary)] flex items-center gap-2.5">
                          <div className="p-1.5 rounded-lg bg-black/5 dark:bg-gray-800 border border-black/10 dark:border-white/10 shrink-0">
                            {getCategoryIcon(proc.category)}
                          </div>
                          <div>
                            <div className="flex items-center gap-1.5">
                              <span className="font-semibold text-[var(--text-primary)] text-xs">{proc.name}</span>
                              {isGrouped && proc.process_count && proc.process_count > 1 && (
                                <span className="text-[10px] text-cyan-600 dark:text-cyan-400">
                                  {isExpanded ? <ChevronDown className="w-3 h-3 inline" /> : <ChevronRight className="w-3 h-3 inline" />}
                                </span>
                              )}
                            </div>
                            {/* Number of processes listed subtly right under application name */}
                            <span className="text-[10px] text-[var(--text-secondary)] font-mono block leading-tight">
                              {isGrouped && proc.process_count && proc.process_count > 1 
                                ? `${proc.process_count} processes` 
                                : proc.category}
                            </span>
                          </div>
                        </td>

                        {visibleColumns.pid && (
                          <td className="py-2.5 px-3 font-mono text-[11px] text-[var(--text-secondary)]">
                            {isGrouped && proc.pids ? `Multiple (${proc.pids.length})` : proc.pid}
                          </td>
                        )}

                        {visibleColumns.sockets && (
                          <td className="py-2.5 px-3">
                            <span className="px-1.5 py-0.5 rounded-full text-[10px] font-mono bg-black/5 dark:bg-gray-800 text-[var(--text-primary)] border border-black/10 dark:border-white/10">
                              {proc.active_connections}
                            </span>
                          </td>
                        )}

                        {/* Download Speed */}
                        {visibleColumns.speed && (
                          <td className="py-2.5 px-3 text-right font-mono font-semibold text-cyan-600 dark:text-cyan-300 min-w-[130px]">
                            <div className="flex flex-col items-end gap-0.5">
                              <span className="tabular-nums">{formatSpeed(proc.download_speed_bps)}</span>
                              <div className="w-20 h-1 bg-black/10 dark:bg-gray-800 rounded-full overflow-hidden">
                                <div
                                  className="h-full bg-cyan-500 transition-all duration-300"
                                  style={{ width: `${dlPct}%` }}
                                />
                              </div>
                            </div>
                          </td>
                        )}

                        {/* Upload Speed */}
                        {visibleColumns.speed && (
                          <td className="py-2.5 px-3 text-right font-mono font-semibold text-purple-600 dark:text-purple-300 min-w-[130px]">
                            <div className="flex flex-col items-end gap-0.5">
                              <span className="tabular-nums">{formatSpeed(proc.upload_speed_bps)}</span>
                              <div className="w-20 h-1 bg-black/10 dark:bg-gray-800 rounded-full overflow-hidden">
                                <div
                                  className="h-full bg-purple-500 transition-all duration-300"
                                  style={{ width: `${ulPct}%` }}
                                />
                              </div>
                            </div>
                          </td>
                        )}

                        {/* Compact Stacked Total Usage Column */}
                        {visibleColumns.totalUsage && (
                          <td className="py-2.5 px-3 text-right font-mono text-[11px] leading-tight min-w-[110px]">
                            <div className="text-cyan-600 dark:text-cyan-400 font-medium">↓ {formatBytes(proc.total_downloaded)}</div>
                            <div className="text-purple-600 dark:text-purple-400 font-medium">↑ {formatBytes(proc.total_uploaded)}</div>
                          </td>
                        )}

                        <td className="py-2.5 px-2 text-center">
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedProcess(proc);
                            }}
                            className="p-1 rounded-lg text-gray-400 hover:text-[var(--text-primary)] hover:bg-black/10 dark:hover:bg-white/10 transition-colors"
                          >
                            <Info className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>

                      {/* Expandable Sub-processes PIDs Row */}
                      {isGrouped && isExpanded && proc.pids && (
                        <tr className="bg-black/[0.03] dark:bg-white/[0.02]">
                          <td colSpan={6} className="py-2 px-4 text-[11px] font-mono text-[var(--text-secondary)]">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="font-semibold text-cyan-500">PIDs ({proc.pids.length}):</span>
                              {proc.pids.map((p) => (
                                <span key={p} className="px-1.5 py-0.5 bg-black/10 dark:bg-gray-800 rounded border border-black/10 dark:border-white/10">
                                  {p}
                                </span>
                              ))}
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Process Detail Drawer Modal */}
      {selectedProcess && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="glass-panel w-full max-w-lg p-5 space-y-4 animate-in fade-in zoom-in duration-200">
            <div className="flex items-center justify-between border-b border-black/10 dark:border-white/10 pb-3">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-xl bg-cyan-500/20 text-cyan-500 dark:text-cyan-300 border border-cyan-500/30">
                  {getCategoryIcon(selectedProcess.category)}
                </div>
                <div>
                  <h3 className="text-base font-bold text-[var(--text-primary)]">{selectedProcess.name}</h3>
                  <span className="text-xs text-[var(--text-secondary)]">
                    {selectedProcess.process_count && selectedProcess.process_count > 1 
                      ? `${selectedProcess.process_count} Sub-processes` 
                      : `PID: ${selectedProcess.pid}`} • {selectedProcess.category}
                  </span>
                </div>
              </div>
              <button
                onClick={() => setSelectedProcess(null)}
                className="p-1 rounded-lg text-gray-400 hover:text-[var(--text-primary)] hover:bg-black/10 dark:hover:bg-white/10"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs font-sans">
              <div className="p-2.5 rounded-xl bg-black/5 dark:bg-gray-900/60 border border-black/5 dark:border-white/5">
                <span className="text-[10px] text-[var(--text-secondary)] block">Download Rate</span>
                <span className="text-base font-bold font-mono text-cyan-600 dark:text-cyan-400">
                  {formatSpeed(selectedProcess.download_speed_bps)}
                </span>
              </div>

              <div className="p-2.5 rounded-xl bg-black/5 dark:bg-gray-900/60 border border-black/5 dark:border-white/5">
                <span className="text-[10px] text-[var(--text-secondary)] block">Upload Rate</span>
                <span className="text-base font-bold font-mono text-purple-600 dark:text-purple-400">
                  {formatSpeed(selectedProcess.upload_speed_bps)}
                </span>
              </div>

              <div className="p-2.5 rounded-xl bg-black/5 dark:bg-gray-900/60 border border-black/5 dark:border-white/5">
                <span className="text-[10px] text-[var(--text-secondary)] block">Session Downloaded</span>
                <span className="text-sm font-bold font-mono text-[var(--text-primary)]">
                  {formatBytes(selectedProcess.total_downloaded)}
                </span>
              </div>

              <div className="p-2.5 rounded-xl bg-black/5 dark:bg-gray-900/60 border border-black/5 dark:border-white/5">
                <span className="text-[10px] text-[var(--text-secondary)] block">Session Uploaded</span>
                <span className="text-sm font-bold font-mono text-[var(--text-primary)]">
                  {formatBytes(selectedProcess.total_uploaded)}
                </span>
              </div>
            </div>

            <div className="p-2.5 rounded-xl bg-black/5 dark:bg-gray-900/40 border border-black/5 dark:border-white/5 text-xs text-[var(--text-secondary)] space-y-1 font-mono">
              <div>Active Sockets: {selectedProcess.active_connections}</div>
              <div>Sub-process Count: {selectedProcess.process_count || 1}</div>
              {selectedProcess.pids && <div>PIDs: {selectedProcess.pids.join(', ')}</div>}
            </div>

            <div className="flex justify-end pt-1">
              <button
                onClick={() => setSelectedProcess(null)}
                className="px-3.5 py-1.5 rounded-xl bg-gray-200 dark:bg-gray-800 text-[var(--text-primary)] text-xs font-medium hover:bg-gray-300 dark:hover:bg-gray-700 transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};
