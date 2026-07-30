// Prevents additional console window on Windows in release, do not remove!
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

mod db;
mod telemetry;

use db::{Database, DailyAppUsage, HistoricalUsageRecord};
use std::sync::{Arc, Mutex};
use tauri::State;
use telemetry::{SystemNetworkSummary, TelemetryState};

struct AppState {
    telemetry: Mutex<TelemetryState>,
    db: Arc<Database>,
}

#[tauri::command]
fn get_network_summary(state: State<'_, AppState>) -> Result<SystemNetworkSummary, String> {
    let mut telemetry = state.telemetry.lock().map_err(|e| e.to_string())?;
    Ok(telemetry.get_telemetry_snapshot())
}

#[tauri::command]
fn get_historical_summary(state: State<'_, AppState>) -> Result<Vec<HistoricalUsageRecord>, String> {
    state.db.get_cumulative_usage().map_err(|e| e.to_string())
}

#[tauri::command]
fn get_daily_history(state: State<'_, AppState>, days: u32) -> Result<Vec<DailyAppUsage>, String> {
    state.db.get_daily_usage_history(days).map_err(|e| e.to_string())
}

#[tauri::command]
fn clear_history(state: State<'_, AppState>) -> Result<(), String> {
    state.db.clear_all_history().map_err(|e| e.to_string())?;
    if let Ok(mut telemetry) = state.telemetry.lock() {
        telemetry.clear_session_totals();
    }
    Ok(())
}

fn main() {
    let database = Arc::new(Database::new().expect("Failed to initialize SQLite database"));
    let telemetry_state = TelemetryState::new(database.clone());

    let app_state = AppState {
        telemetry: Mutex::new(telemetry_state),
        db: database,
    };

    tauri::Builder::default()
        .plugin(tauri_plugin_shell::init())
        .manage(app_state)
        .invoke_handler(tauri::generate_handler![
            get_network_summary,
            get_historical_summary,
            get_daily_history,
            clear_history
        ])
        .run(tauri::generate_context!())
        .expect("error while running NetPulse application");
}
