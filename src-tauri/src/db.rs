use rusqlite::{params, Connection, Result};
use serde::{Deserialize, Serialize};
use std::fs;
use std::path::PathBuf;
use std::sync::Mutex;
use std::time::{SystemTime, UNIX_EPOCH};

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct HistoricalUsageRecord {
    pub id: i64,
    pub app_name: String,
    pub total_download_bytes: u64,
    pub total_upload_bytes: u64,
    pub last_seen_timestamp: u64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct DailyAppUsage {
    pub date_str: String,
    pub app_name: String,
    pub download_bytes: u64,
    pub upload_bytes: u64,
}

pub struct AppUsageDelta {
    pub app_name: String,
    pub delta_download: u64,
    pub delta_upload: u64,
}

pub struct Database {
    pub conn: Mutex<Connection>,
}

impl Database {
    pub fn new() -> Result<Self> {
        let mut db_dir = dirs_or_fallback();
        fs::create_dir_all(&db_dir).ok();
        db_dir.push("netpulse.db");

        let conn = Connection::open(&db_dir)?;
        
        // WAL mode for fast lightweight writes
        conn.pragma_update(None, "journal_mode", "WAL")?;
        conn.pragma_update(None, "synchronous", "NORMAL")?;

        conn.execute(
            "CREATE TABLE IF NOT EXISTS app_cumulative_usage (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                app_name TEXT UNIQUE NOT NULL,
                total_download_bytes INTEGER NOT NULL DEFAULT 0,
                total_upload_bytes INTEGER NOT NULL DEFAULT 0,
                last_seen_timestamp INTEGER NOT NULL
            );",
            [],
        )?;

        conn.execute(
            "CREATE TABLE IF NOT EXISTS daily_app_usage (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                date_str TEXT NOT NULL,
                app_name TEXT NOT NULL,
                download_bytes INTEGER NOT NULL DEFAULT 0,
                upload_bytes INTEGER NOT NULL DEFAULT 0,
                UNIQUE(date_str, app_name)
            );",
            [],
        )?;

        Ok(Self {
            conn: Mutex::new(conn),
        })
    }

    pub fn record_usage_deltas_batch(&self, deltas: &[AppUsageDelta]) -> Result<()> {
        if deltas.is_empty() {
            return Ok(());
        }

        let now = SystemTime::now()
            .duration_since(UNIX_EPOCH)
            .unwrap_or_default()
            .as_secs();

        let date_str = chrono::Local::now().format("%Y-%m-%d").to_string();

        let mut conn = self.conn.lock().unwrap();
        let tx = conn.transaction()?;

        {
            let mut stmt_cum = tx.prepare_cached(
                "INSERT INTO app_cumulative_usage (app_name, total_download_bytes, total_upload_bytes, last_seen_timestamp)
                 VALUES (?1, ?2, ?3, ?4)
                 ON CONFLICT(app_name) DO UPDATE SET
                    total_download_bytes = total_download_bytes + ?2,
                    total_upload_bytes = total_upload_bytes + ?3,
                    last_seen_timestamp = ?4;",
            )?;

            let mut stmt_daily = tx.prepare_cached(
                "INSERT INTO daily_app_usage (date_str, app_name, download_bytes, upload_bytes)
                 VALUES (?1, ?2, ?3, ?4)
                 ON CONFLICT(date_str, app_name) DO UPDATE SET
                    download_bytes = download_bytes + ?3,
                    upload_bytes = upload_bytes + ?4;",
            )?;

            for item in deltas {
                if item.delta_download == 0 && item.delta_upload == 0 {
                    continue;
                }
                stmt_cum.execute(params![item.app_name, item.delta_download as i64, item.delta_upload as i64, now as i64])?;
                stmt_daily.execute(params![date_str, item.app_name, item.delta_download as i64, item.delta_upload as i64])?;
            }
        }

        tx.commit()?;
        Ok(())
    }

    pub fn get_cumulative_usage(&self) -> Result<Vec<HistoricalUsageRecord>> {
        let conn = self.conn.lock().unwrap();
        let mut stmt = conn.prepare(
            "SELECT id, app_name, total_download_bytes, total_upload_bytes, last_seen_timestamp 
             FROM app_cumulative_usage 
             ORDER BY (total_download_bytes + total_upload_bytes) DESC 
             LIMIT 100",
        )?;

        let rows = stmt.query_map([], |row| {
            let dl: i64 = row.get(2)?;
            let ul: i64 = row.get(3)?;
            let ts: i64 = row.get(4)?;
            Ok(HistoricalUsageRecord {
                id: row.get(0)?,
                app_name: row.get(1)?,
                total_download_bytes: dl as u64,
                total_upload_bytes: ul as u64,
                last_seen_timestamp: ts as u64,
            })
        })?;

        let mut results = Vec::new();
        for r in rows {
            results.push(r?);
        }
        Ok(results)
    }

    pub fn get_daily_usage_history(&self, days: u32) -> Result<Vec<DailyAppUsage>> {
        let conn = self.conn.lock().unwrap();
        let limit_date = (chrono::Local::now() - chrono::Duration::days(days as i64))
            .format("%Y-%m-%d")
            .to_string();

        let mut stmt = conn.prepare(
            "SELECT date_str, app_name, download_bytes, upload_bytes 
             FROM daily_app_usage 
             WHERE date_str >= ?1 
             ORDER BY date_str DESC, (download_bytes + upload_bytes) DESC",
        )?;

        let rows = stmt.query_map(params![limit_date], |row| {
            let dl: i64 = row.get(2)?;
            let ul: i64 = row.get(3)?;
            Ok(DailyAppUsage {
                date_str: row.get(0)?,
                app_name: row.get(1)?,
                download_bytes: dl as u64,
                upload_bytes: ul as u64,
            })
        })?;

        let mut results = Vec::new();
        for r in rows {
            results.push(r?);
        }
        Ok(results)
    }

    pub fn get_today_usage_map(&self) -> Result<std::collections::HashMap<String, (u64, u64)>> {
        let conn = self.conn.lock().unwrap();
        let today_str = chrono::Local::now().format("%Y-%m-%d").to_string();
        
        let mut stmt = conn.prepare(
            "SELECT app_name, download_bytes, upload_bytes 
             FROM daily_app_usage 
             WHERE date_str = ?1"
        )?;
        
        let rows = stmt.query_map(params![today_str], |row| {
            let app_name: String = row.get(0)?;
            let dl: i64 = row.get(1)?;
            let ul: i64 = row.get(2)?;
            Ok((app_name, (dl as u64, ul as u64)))
        })?;
        
        let mut map = std::collections::HashMap::new();
        for r in rows {
            if let Ok((app, (dl, ul))) = r {
                map.insert(app, (dl, ul));
            }
        }
        Ok(map)
    }

    pub fn clear_all_history(&self) -> Result<()> {
        let conn = self.conn.lock().unwrap();
        conn.execute("DELETE FROM app_cumulative_usage;", [])?;
        conn.execute("DELETE FROM daily_app_usage;", [])?;
        Ok(())
    }
}

fn dirs_or_fallback() -> PathBuf {
    if let Some(mut dir) = dirs::data_dir() {
        dir.push("netpulse");
        dir
    } else {
        PathBuf::from("./.netpulse_data")
    }
}

mod dirs {
    use std::path::PathBuf;
    pub fn data_dir() -> Option<PathBuf> {
        std::env::var_os("HOME").map(|h| PathBuf::from(h).join(".local").join("share"))
    }
}
