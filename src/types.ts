export interface ProcessNetworkStats {
  pid: number;
  name: string;
  download_speed_bps: number;
  upload_speed_bps: number;
  total_downloaded: number;
  total_uploaded: number;
  active_connections: number;
  category: string;
  process_count?: number;
  pids?: number[];
}

export interface SystemNetworkSummary {
  total_download_speed: number;
  total_upload_speed: number;
  session_total_download: number;
  session_total_upload: number;
  active_process_count: number;
  engine_name: string;
  is_privileged: boolean;
  processes: ProcessNetworkStats[];
}

export interface HistoricalUsageRecord {
  id: number;
  app_name: string;
  total_download_bytes: number;
  total_upload_bytes: number;
  last_seen_timestamp: number;
}

export interface DailyAppUsage {
  date_str: string;
  app_name: string;
  download_bytes: number;
  upload_bytes: number;
}

export type ActiveTab = 'live' | 'history' | 'settings';
export type ThemeMode = 'system' | 'dark' | 'light';

export type SortField = 'name' | 'pid' | 'download_speed_bps' | 'upload_speed_bps' | 'total_downloaded' | 'total_uploaded' | 'total_combined' | 'active_connections';
export type SortDirection = 'asc' | 'desc';
