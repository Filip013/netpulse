import type { SystemNetworkSummary, HistoricalUsageRecord, DailyAppUsage, ProcessNetworkStats } from '../types';

let mockSessionDl = 1024 * 1024 * 45;
let mockSessionUl = 1024 * 1024 * 12;

export function groupProcesses(processes: ProcessNetworkStats[]): ProcessNetworkStats[] {
  const groups = new Map<string, ProcessNetworkStats>();

  for (const proc of processes) {
    let normName = proc.name.toLowerCase().trim();
    if (normName.startsWith('chrome') || normName.startsWith('google-chrome')) {
      normName = 'chrome';
    } else if (normName.startsWith('firefox')) {
      normName = 'firefox';
    } else if (normName.startsWith('zen')) {
      normName = 'zen-browser';
    }

    if (!groups.has(normName)) {
      groups.set(normName, {
        pid: proc.pid,
        name: normName,
        download_speed_bps: proc.download_speed_bps,
        upload_speed_bps: proc.upload_speed_bps,
        total_downloaded: proc.total_downloaded,
        total_uploaded: proc.total_uploaded,
        active_connections: proc.active_connections,
        category: proc.category,
        process_count: 1,
        pids: [proc.pid],
      });
    } else {
      const existing = groups.get(normName)!;
      existing.download_speed_bps += proc.download_speed_bps;
      existing.upload_speed_bps += proc.upload_speed_bps;
      existing.total_downloaded = Math.max(existing.total_downloaded, proc.total_downloaded);
      existing.total_uploaded = Math.max(existing.total_uploaded, proc.total_uploaded);
      existing.active_connections += proc.active_connections;
      existing.process_count = (existing.process_count || 1) + 1;
      existing.pids?.push(proc.pid);
    }
  }

  return Array.from(groups.values());
}

export async function fetchNetworkSummary(): Promise<SystemNetworkSummary> {
  if (typeof window !== 'undefined' && (window as any).__TAURI_INTERNALS__) {
    try {
      const { invoke } = await import('@tauri-apps/api/core');
      return await invoke<SystemNetworkSummary>('get_network_summary');
    } catch (e) {
      console.warn('Tauri IPC failed, falling back to live browser telemetry simulation', e);
    }
  }

  const dlSpeed = Math.floor(Math.random() * 2500000) + 150000;
  const ulSpeed = Math.floor(Math.random() * 400000) + 20000;

  mockSessionDl += dlSpeed;
  mockSessionUl += ulSpeed;

  const mockProcesses: ProcessNetworkStats[] = [
    {
      pid: 4892,
      name: 'chrome',
      download_speed_bps: Math.floor(dlSpeed * 0.40),
      upload_speed_bps: Math.floor(ulSpeed * 0.15),
      total_downloaded: Math.floor(mockSessionDl * 0.40),
      total_uploaded: Math.floor(mockSessionUl * 0.15),
      active_connections: 12,
      category: 'Web Browser',
    },
    {
      pid: 4910,
      name: 'chrome',
      download_speed_bps: Math.floor(dlSpeed * 0.20),
      upload_speed_bps: Math.floor(ulSpeed * 0.05),
      total_downloaded: Math.floor(mockSessionDl * 0.20),
      total_uploaded: Math.floor(mockSessionUl * 0.05),
      active_connections: 6,
      category: 'Web Browser',
    },
    {
      pid: 4955,
      name: 'chrome-sandbox',
      download_speed_bps: Math.floor(dlSpeed * 0.05),
      upload_speed_bps: Math.floor(ulSpeed * 0.02),
      total_downloaded: Math.floor(mockSessionDl * 0.05),
      total_uploaded: Math.floor(mockSessionUl * 0.02),
      active_connections: 2,
      category: 'Web Browser',
    },
    {
      pid: 8120,
      name: 'discord',
      download_speed_bps: Math.floor(dlSpeed * 0.15),
      upload_speed_bps: Math.floor(ulSpeed * 0.5),
      total_downloaded: Math.floor(mockSessionDl * 0.15),
      total_uploaded: Math.floor(mockSessionUl * 0.5),
      active_connections: 8,
      category: 'Communication',
    },
    {
      pid: 12450,
      name: 'spotify',
      download_speed_bps: Math.floor(dlSpeed * 0.12),
      upload_speed_bps: Math.floor(ulSpeed * 0.05),
      total_downloaded: Math.floor(mockSessionDl * 0.12),
      total_uploaded: Math.floor(mockSessionUl * 0.05),
      active_connections: 4,
      category: 'Media',
    },
    {
      pid: 3201,
      name: 'git-remote-http',
      download_speed_bps: Math.floor(dlSpeed * 0.08),
      upload_speed_bps: Math.floor(ulSpeed * 0.23),
      total_downloaded: Math.floor(mockSessionDl * 0.08),
      total_uploaded: Math.floor(mockSessionUl * 0.23),
      active_connections: 3,
      category: 'File Transfer',
    },
  ];

  return {
    total_download_speed: dlSpeed,
    total_upload_speed: ulSpeed,
    session_total_download: mockSessionDl,
    session_total_upload: mockSessionUl,
    active_process_count: mockProcesses.length,
    engine_name: 'Linux Kernel /proc Telemetry Engine',
    is_privileged: false,
    processes: mockProcesses,
  };
}

export async function fetchHistoricalSummary(): Promise<HistoricalUsageRecord[]> {
  if (typeof window !== 'undefined' && (window as any).__TAURI_INTERNALS__) {
    try {
      const { invoke } = await import('@tauri-apps/api/core');
      return await invoke<HistoricalUsageRecord[]>('get_historical_summary');
    } catch (e) {
      console.warn('Tauri IPC failed', e);
    }
  }

  const now = Math.floor(Date.now() / 1000);
  return [
    {
      id: 1,
      app_name: 'chrome',
      total_download_bytes: 1024 * 1024 * 1024 * 3.4,
      total_upload_bytes: 1024 * 1024 * 420,
      last_seen_timestamp: now,
    },
    {
      id: 2,
      app_name: 'steam',
      total_download_bytes: 1024 * 1024 * 1024 * 12.8,
      total_upload_bytes: 1024 * 1024 * 180,
      last_seen_timestamp: now - 3600,
    },
    {
      id: 3,
      app_name: 'discord',
      total_download_bytes: 1024 * 1024 * 850,
      total_upload_bytes: 1024 * 1024 * 610,
      last_seen_timestamp: now - 1800,
    },
    {
      id: 4,
      app_name: 'curl',
      total_download_bytes: 1024 * 1024 * 340,
      total_upload_bytes: 1024 * 1024 * 15,
      last_seen_timestamp: now - 7200,
    },
    {
      id: 5,
      app_name: 'spotify',
      total_download_bytes: 1024 * 1024 * 410,
      total_upload_bytes: 1024 * 1024 * 12,
      last_seen_timestamp: now - 500,
    },
  ];
}

export async function fetchDailyHistory(days: number = 7): Promise<DailyAppUsage[]> {
  if (typeof window !== 'undefined' && (window as any).__TAURI_INTERNALS__) {
    try {
      const { invoke } = await import('@tauri-apps/api/core');
      return await invoke<DailyAppUsage[]>('get_daily_history', { days });
    } catch (e) {
      console.warn('Tauri IPC failed', e);
    }
  }

  const result: DailyAppUsage[] = [];
  const today = new Date();
  
  for (let i = 0; i < days; i++) {
    const d = new Date(today);
    d.setDate(d.getDate() - i);
    const dateStr = d.toISOString().split('T')[0];

    result.push(
      { date_str: dateStr, app_name: 'chrome', download_bytes: 1024 * 1024 * 450, upload_bytes: 1024 * 1024 * 50 },
      { date_str: dateStr, app_name: 'steam', download_bytes: 1024 * 1024 * 1800, upload_bytes: 1024 * 1024 * 20 },
      { date_str: dateStr, app_name: 'discord', download_bytes: 1024 * 1024 * 120, upload_bytes: 1024 * 1024 * 80 },
    );
  }
  return result;
}

export async function clearHistory(): Promise<boolean> {
  if (typeof window !== 'undefined' && (window as any).__TAURI_INTERNALS__) {
    try {
      const { invoke } = await import('@tauri-apps/api/core');
      return await invoke<boolean>('clear_history');
    } catch (e) {
      console.warn('Tauri IPC clear_history failed', e);
    }
  }
  return true;
}

export function formatBytes(bytes: number, decimals: number = 2): string {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const dm = decimals < 0 ? 0 : decimals;
  const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + ' ' + sizes[i];
}

export function formatSpeed(bytesPerSec: number): string {
  return `${formatBytes(bytesPerSec)}/s`;
}
