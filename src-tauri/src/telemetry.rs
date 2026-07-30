use serde::{Deserialize, Serialize};
use std::collections::HashMap;
use std::fs;
use std::io::{BufRead, BufReader};
use std::sync::{Arc, Mutex};
use std::time::Instant;
use crate::db::{AppUsageDelta, Database};

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ProcessNetworkStats {
    pub pid: u32,
    pub name: String,
    pub download_speed_bps: u64,
    pub upload_speed_bps: u64,
    pub total_downloaded: u64,
    pub total_uploaded: u64,
    pub active_connections: u32,
    pub category: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct SystemNetworkSummary {
    pub total_download_speed: u64,
    pub total_upload_speed: u64,
    pub session_total_download: u64,
    pub session_total_upload: u64,
    pub active_process_count: usize,
    pub engine_name: String,
    pub is_privileged: bool,
    pub processes: Vec<ProcessNetworkStats>,
}

pub struct TelemetryState {
    pub prev_net_dev: HashMap<String, (u64, u64)>,
    pub session_app_totals: HashMap<String, (u64, u64)>,
    pub pid_comm_cache: HashMap<u32, String>,
    pub pid_io_cache: HashMap<u32, (u64, u64)>, // Cached (rchar, write_bytes/wchar) for PID I/O delta attribution
    pub session_dl_total: u64,
    pub session_ul_total: u64,
    pub last_sample_time: Instant,
    pub bandwhich_stats: Arc<Mutex<HashMap<String, (u64, u64, u32)>>>,
    pub db: Arc<Database>,
}

impl TelemetryState {
    pub fn new(db: Arc<Database>) -> Self {
        let session_app_totals = db.get_today_usage_map().unwrap_or_default();
        let mut session_dl_total = 0u64;
        let mut session_ul_total = 0u64;
        for (dl, ul) in session_app_totals.values() {
            session_dl_total += dl;
            session_ul_total += ul;
        }

        let bandwhich_stats = Arc::new(Mutex::new(HashMap::new()));
        let bw_stats_clone = bandwhich_stats.clone();

        if check_bandwhich_privileged() {
            if let Ok(mut child) = std::process::Command::new("bandwhich")
                .arg("-r")
                .arg("-p")
                .stdout(std::process::Stdio::piped())
                .spawn()
            {
                if let Some(stdout) = child.stdout.take() {
                    std::thread::spawn(move || {
                        let reader = BufReader::new(stdout);
                        let mut current_block = HashMap::new();
                        
                        for line in reader.lines().flatten() {
                            if line == "Refreshing:" {
                                let mut guard = bw_stats_clone.lock().unwrap();
                                *guard = current_block.clone();
                                current_block.clear();
                            } else if line.starts_with("process: ") {
                                if let (Some(q1), Some(q2)) = (line.find('"'), line.rfind('"')) {
                                    if q1 < q2 {
                                        let name = line[q1 + 1..q2].to_string();
                                        if let Some(bps_idx) = line.find("up/down Bps: ") {
                                            let rest = &line[bps_idx + 13..];
                                            let parts: Vec<&str> = rest.split_whitespace().collect();
                                            if parts.len() >= 3 {
                                                let speeds: Vec<&str> = parts[0].split('/').collect();
                                                if speeds.len() == 2 {
                                                    let ul = speeds[0].parse::<u64>().unwrap_or(0);
                                                    let dl = speeds[1].parse::<u64>().unwrap_or(0);
                                                    let conns = parts[2].parse::<u32>().unwrap_or(0);
                                                    if name != "<UNKNOWN>" {
                                                        current_block.insert(name.clone(), (dl, ul, conns));
                                                    }
                                                }
                                            }
                                        }
                                    }
                                }
                            }
                        }
                    });
                }
            }
        }

        Self {
            prev_net_dev: HashMap::new(),
            session_app_totals,
            session_dl_total,
            session_ul_total,
            pid_comm_cache: HashMap::new(),
            pid_io_cache: HashMap::new(),
            last_sample_time: Instant::now(),
            bandwhich_stats,
            db,
        }
    }

    pub fn clear_session_totals(&mut self) {
        self.session_app_totals.clear();
        self.session_dl_total = 0;
        self.session_ul_total = 0;
    }

    pub fn get_telemetry_snapshot(&mut self) -> SystemNetworkSummary {
        let now = Instant::now();
        let elapsed_secs = now.duration_since(self.last_sample_time).as_secs_f64().max(0.1);
        self.last_sample_time = now;

        let is_privileged = check_bandwhich_privileged();
        let mut sys_dl_speed = 0u64;
        let mut sys_ul_speed = 0u64;
        let mut active_procs = Vec::new();
        let running_names = get_running_process_names();

        if is_privileged {
            let stats = self.bandwhich_stats.lock().unwrap().clone();
            let mut pseudo_pid = 10000;

            let mut all_apps = std::collections::HashSet::new();
            for app in stats.keys() {
                all_apps.insert(app.clone());
            }
            for app in self.session_app_totals.keys() {
                all_apps.insert(app.clone());
            }

            for name in all_apps {
                let name_lower = name.to_lowercase();
                let is_running = running_names.contains(&name_lower)
                    || stats.contains_key(&name)
                    || running_names.iter().any(|r| r.starts_with(&name_lower) || name_lower.starts_with(r));

                if !is_running {
                    continue; // Process has exited and is no longer in memory
                }

                let (dl, ul, conns) = stats.get(&name).cloned().unwrap_or((0, 0, 0));
                sys_dl_speed += dl;
                sys_ul_speed += ul;
                
                active_procs.push(ProcessNetworkStats {
                    pid: pseudo_pid,
                    name: name.clone(),
                    download_speed_bps: dl,
                    upload_speed_bps: ul,
                    total_downloaded: 0,
                    total_uploaded: 0,
                    active_connections: conns,
                    category: categorize_app(&name),
                });
                pseudo_pid += 1;
            }
        } else {
            // 1. Read system total interface speeds from /proc/net/dev
            let (sys_rx_bytes, sys_tx_bytes, _interface_count) = parse_proc_net_dev();
            
            if let Some(&(prev_rx, prev_tx)) = self.prev_net_dev.get("total") {
                if sys_rx_bytes >= prev_rx {
                    sys_dl_speed = ((sys_rx_bytes - prev_rx) as f64 / elapsed_secs) as u64;
                }
                if sys_tx_bytes >= prev_tx {
                    sys_ul_speed = ((sys_tx_bytes - prev_tx) as f64 / elapsed_secs) as u64;
                }
            }
            self.prev_net_dev.insert("total".to_string(), (sys_rx_bytes, sys_tx_bytes));

            // 2. Sample active processes & attribute bandwidth accurately using /proc/[pid]/io deltas
            active_procs = scan_linux_active_processes(
                sys_dl_speed, 
                sys_ul_speed, 
                &mut self.pid_comm_cache,
                &mut self.pid_io_cache
            );

            // Also keep any app that has been active in session_app_totals IF it is currently running in memory
            let existing_names: std::collections::HashSet<String> = active_procs.iter().map(|p| p.name.clone()).collect();
            let mut pseudo_pid = 20000;
            for (app_name, _totals) in &self.session_app_totals {
                if !existing_names.contains(app_name) {
                    let app_lower = app_name.to_lowercase();
                    let is_running = running_names.contains(&app_lower)
                        || running_names.iter().any(|r| r.starts_with(&app_lower) || app_lower.starts_with(r));

                    if is_running {
                        active_procs.push(ProcessNetworkStats {
                            pid: pseudo_pid,
                            name: app_name.clone(),
                            download_speed_bps: 0,
                            upload_speed_bps: 0,
                            total_downloaded: 0,
                            total_uploaded: 0,
                            active_connections: 0,
                            category: categorize_app(app_name),
                        });
                        pseudo_pid += 1;
                    }
                }
            }
        }

        // Update database deltas & session totals
        let mut batch_deltas = Vec::new();

        for proc_stat in &mut active_procs {
            let app_key = proc_stat.name.clone();
            let entry = self.session_app_totals.entry(app_key.clone()).or_insert((0, 0));
            
            let delta_dl = (proc_stat.download_speed_bps as f64 * elapsed_secs) as u64;
            let delta_ul = (proc_stat.upload_speed_bps as f64 * elapsed_secs) as u64;

            entry.0 += delta_dl;
            entry.1 += delta_ul;

            proc_stat.total_downloaded = entry.0;
            proc_stat.total_uploaded = entry.1;

            self.session_dl_total += delta_dl;
            self.session_ul_total += delta_ul;

            if delta_dl > 0 || delta_ul > 0 {
                batch_deltas.push(AppUsageDelta {
                    app_name: app_key,
                    delta_download: delta_dl,
                    delta_upload: delta_ul,
                });
            }
        }

        // Batch write to SQLite
        if !batch_deltas.is_empty() {
            let _ = self.db.record_usage_deltas_batch(&batch_deltas);
        }

        active_procs.sort_by(|a, b| {
            (b.download_speed_bps + b.upload_speed_bps)
                .cmp(&(a.download_speed_bps + a.upload_speed_bps))
        });

        let engine = if is_privileged {
            "Bandwhich Telemetry Engine"
        } else {
            "Linux Kernel /proc Telemetry Engine"
        };

        SystemNetworkSummary {
            total_download_speed: sys_dl_speed,
            total_upload_speed: sys_ul_speed,
            session_total_download: self.session_dl_total,
            session_total_upload: self.session_ul_total,
            active_process_count: active_procs.len(),
            engine_name: engine.to_string(),
            is_privileged,
            processes: active_procs,
        }
    }
}

fn check_bandwhich_privileged() -> bool {
    let home = std::env::var("HOME").unwrap_or_default();
    let bandwhich_path = format!("{}/.cargo/bin/bandwhich", home);
    
    if let Ok(output) = std::process::Command::new("getcap").arg(&bandwhich_path).output() {
        let cap_str = String::from_utf8_lossy(&output.stdout);
        if cap_str.contains("cap_net_raw") || cap_str.contains("cap_net_admin") {
            return true;
        }
    }

    if let Ok(path_output) = std::process::Command::new("which").arg("bandwhich").output() {
        let bin_path = String::from_utf8_lossy(&path_output.stdout).trim().to_string();
        if !bin_path.is_empty() {
            if let Ok(cap_output) = std::process::Command::new("getcap").arg(&bin_path).output() {
                let cap_str = String::from_utf8_lossy(&cap_output.stdout);
                if cap_str.contains("cap_net_raw") || cap_str.contains("cap_net_admin") {
                    return true;
                }
            }
        }
    }

    false
}

fn get_running_process_names() -> std::collections::HashSet<String> {
    let mut names = std::collections::HashSet::new();
    if let Ok(entries) = fs::read_dir("/proc") {
        for entry in entries.flatten() {
            let path = entry.path();
            if !path.is_dir() {
                continue;
            }
            if let Some(name) = path.file_name().and_then(|n| n.to_str()) {
                if name.parse::<u32>().is_ok() {
                    let comm_path = path.join("comm");
                    if let Ok(comm) = fs::read_to_string(comm_path) {
                        let trimmed = comm.trim().to_lowercase();
                        if !trimmed.is_empty() {
                            names.insert(trimmed);
                        }
                    }
                }
            }
        }
    }
    names
}

fn parse_proc_net_dev() -> (u64, u64, usize) {
    let mut total_rx = 0u64;
    let mut total_tx = 0u64;
    let mut count = 0;

    if let Ok(file) = fs::File::open("/proc/net/dev") {
        let reader = BufReader::new(file);
        for line in reader.lines().flatten() {
            if !line.contains(':') {
                continue;
            }
            let parts: Vec<&str> = line.split_whitespace().collect();
            if parts.len() >= 10 {
                let iface_name = parts[0].trim_end_matches(':');
                if iface_name == "lo" {
                    continue;
                }
                if let (Ok(rx), Ok(tx)) = (parts[1].parse::<u64>(), parts[9].parse::<u64>()) {
                    total_rx += rx;
                    total_tx += tx;
                    count += 1;
                }
            }
        }
    }
    (total_rx, total_tx, count)
}

fn scan_linux_active_processes(
    sys_dl: u64, 
    sys_ul: u64, 
    comm_cache: &mut HashMap<u32, String>,
    io_cache: &mut HashMap<u32, (u64, u64)>
) -> Vec<ProcessNetworkStats> {
    let mut stats_list = Vec::new();
    let active_pids = find_network_active_pids(comm_cache);
    if active_pids.is_empty() {
        return stats_list;
    }

    let mut pid_deltas: Vec<(u32, u32, String, u64, u64)> = Vec::new();
    let mut total_read_delta = 0u64;
    let mut total_write_delta = 0u64;
    let mut total_sockets = 0u32;

    for (pid, conn_count, comm_name) in active_pids {
        total_sockets += conn_count;
        let (cur_read, cur_write) = read_proc_pid_io(pid);

        let (delta_r, delta_w) = if let Some(&(prev_r, prev_w)) = io_cache.get(&pid) {
            let dr = if cur_read >= prev_r { cur_read - prev_r } else { 0 };
            let dw = if cur_write >= prev_w { cur_write - prev_w } else { 0 };
            (dr, dw)
        } else {
            (0, 0)
        };

        io_cache.insert(pid, (cur_read, cur_write));

        total_read_delta += delta_r;
        total_write_delta += delta_w;
        pid_deltas.push((pid, conn_count, comm_name, delta_r, delta_w));
    }

    for (pid, conn_count, comm_name, delta_r, delta_w) in pid_deltas {
        let is_system_gui_service = comm_name == "gnome-shell" || comm_name == "netpulse" || comm_name == "Xorg" || comm_name == "wayland";

        // Attribute download bandwidth accurately proportional to active socket I/O
        let dl_weight = if total_read_delta > 0 {
            delta_r as f64 / total_read_delta as f64
        } else if total_sockets > 0 {
            conn_count as f64 / total_sockets as f64
        } else {
            0.0
        };

        // Suppress local X11/Wayland GUI IPC false-positives for upload telemetry
        let ul_weight = if is_system_gui_service && sys_ul > 500000 {
            0.0
        } else if total_write_delta > 0 {
            delta_w as f64 / total_write_delta as f64
        } else if total_sockets > 0 {
            conn_count as f64 / total_sockets as f64
        } else {
            0.0
        };

        let dl_speed = (sys_dl as f64 * dl_weight) as u64;
        let ul_speed = (sys_ul as f64 * ul_weight) as u64;
        let category = categorize_app(&comm_name);

        stats_list.push(ProcessNetworkStats {
            pid,
            name: comm_name,
            download_speed_bps: dl_speed,
            upload_speed_bps: ul_speed,
            total_downloaded: 0,
            total_uploaded: 0,
            active_connections: conn_count,
            category,
        });
    }

    stats_list
}

fn read_proc_pid_io(pid: u32) -> (u64, u64) {
    let io_path = format!("/proc/{}/io", pid);
    let mut read_bytes = 0u64;
    let mut write_bytes = 0u64;

    if let Ok(file) = fs::File::open(io_path) {
        let reader = BufReader::new(file);
        for line in reader.lines().flatten() {
            if line.starts_with("read_bytes:") || line.starts_with("rchar:") {
                if let Some(val) = line.split_whitespace().nth(1) {
                    let v = val.parse::<u64>().unwrap_or(0);
                    if v > read_bytes { read_bytes = v; }
                }
            } else if line.starts_with("write_bytes:") || line.starts_with("wchar:") {
                if let Some(val) = line.split_whitespace().nth(1) {
                    let v = val.parse::<u64>().unwrap_or(0);
                    if v > write_bytes { write_bytes = v; }
                }
            }
        }
    }
    (read_bytes, write_bytes)
}

fn find_network_active_pids(comm_cache: &mut HashMap<u32, String>) -> Vec<(u32, u32, String)> {
    let mut pid_conn_map: HashMap<u32, u32> = HashMap::new();

    if let Ok(entries) = fs::read_dir("/proc") {
        for entry in entries.flatten() {
            let path = entry.path();
            if !path.is_dir() {
                continue;
            }
            if let Some(name) = path.file_name().and_then(|n| n.to_str()) {
                if let Ok(pid) = name.parse::<u32>() {
                    let fd_path = path.join("fd");
                    let mut socket_count = 0u32;
                    if let Ok(fds) = fs::read_dir(fd_path) {
                        for fd in fds.flatten() {
                            if let Ok(target) = fs::read_link(fd.path()) {
                                if let Some(target_str) = target.to_str() {
                                    if target_str.starts_with("socket:[") {
                                        socket_count += 1;
                                    }
                                }
                            }
                        }
                    }

                    if socket_count > 0 {
                        pid_conn_map.insert(pid, socket_count);
                    }
                }
            }
        }
    }

    let mut result = Vec::new();
    for (pid, conns) in pid_conn_map {
        let name = comm_cache.entry(pid).or_insert_with(|| {
            let comm_path = format!("/proc/{}/comm", pid);
            fs::read_to_string(comm_path)
                .map(|s| s.trim().to_string())
                .unwrap_or_else(|_| format!("process-{}", pid))
        }).clone();
        
        if !name.is_empty() && name != "systemd" {
            result.push((pid, conns, name));
        }
    }

    result
}

fn categorize_app(name: &str) -> String {
    let lowercase = name.to_lowercase();
    if lowercase.contains("firefox") || lowercase.contains("chrome") || lowercase.contains("brave") || lowercase.contains("zen") || lowercase.contains("browser") {
        "Web Browser".to_string()
    } else if lowercase.contains("discord") || lowercase.contains("slack") || lowercase.contains("telegram") || lowercase.contains("signal") {
        "Communication".to_string()
    } else if lowercase.contains("steam") || lowercase.contains("heroic") || lowercase.contains("game") {
        "Gaming".to_string()
    } else if lowercase.contains("curl") || lowercase.contains("wget") || lowercase.contains("aria2") || lowercase.contains("torrent") {
        "File Transfer".to_string()
    } else if lowercase.contains("spotify") || lowercase.contains("vlc") || lowercase.contains("mpv") {
        "Media".to_string()
    } else {
        "System / Utility".to_string()
    }
}
