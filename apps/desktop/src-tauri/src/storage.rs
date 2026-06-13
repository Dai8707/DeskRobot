use chrono::{Local, NaiveDate, Timelike};
use serde::{Deserialize, Serialize};
use std::collections::HashMap;
use std::fs;
use std::path::PathBuf;
use std::sync::OnceLock;
use tauri::{AppHandle, Manager};

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct PetState {
    pub name: String,
    pub skin_path: String,
    pub scale: f64,
    pub position_x: i32,
    pub position_y: i32,
    pub mood: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Progression {
    pub exp: i32,
    pub level: i32,
    pub total_companion_minutes: i32,
    pub last_daily_bonus_date: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct AppSettings {
    pub autostart: bool,
    pub always_on_top: bool,
    pub pet_scale: f64,
    pub first_launch_done: bool,
    pub api_base_url: String,
}

impl Default for AppSettings {
    fn default() -> Self {
        Self {
            autostart: false,
            always_on_top: true,
            pet_scale: 1.0,
            first_launch_done: false,
            api_base_url: "http://localhost:3000/api/v1".into(),
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct AppData {
    pub pet: PetState,
    pub progression: Progression,
    #[serde(default)]
    pub settings: AppSettings,
}

impl Default for AppData {
    fn default() -> Self {
        Self {
            pet: PetState {
                name: "小精灵".into(),
                skin_path: "default".into(),
                scale: 1.0,
                position_x: 100,
                position_y: 100,
                mood: "normal".into(),
            },
            progression: Progression {
                exp: 0,
                level: 1,
                total_companion_minutes: 0,
                last_daily_bonus_date: None,
            },
            settings: AppSettings::default(),
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct AuthState {
    pub access_token: String,
    pub refresh_token: String,
}

type QuotePools = HashMap<String, Vec<String>>;

fn quote_pools() -> &'static QuotePools {
    static POOLS: OnceLock<QuotePools> = OnceLock::new();
    POOLS.get_or_init(|| {
        let raw = include_str!("../assets/quotes.json");
        serde_json::from_str(raw).unwrap_or_default()
    })
}

fn data_path(app: &AppHandle) -> Result<PathBuf, String> {
    let dir = app
        .path()
        .app_data_dir()
        .map_err(|e| format!("无法获取数据目录: {e}"))?;
    fs::create_dir_all(&dir).map_err(|e| format!("创建数据目录失败: {e}"))?;
    Ok(dir.join("deskrobot.json"))
}

fn auth_path(app: &AppHandle) -> Result<PathBuf, String> {
    let dir = app
        .path()
        .app_data_dir()
        .map_err(|e| format!("无法获取数据目录: {e}"))?;
    Ok(dir.join("auth.json"))
}

pub fn load(app: &AppHandle) -> Result<AppData, String> {
    let path = data_path(app)?;
    if !path.exists() {
        return Ok(AppData::default());
    }
    let content = fs::read_to_string(&path).map_err(|e| format!("读取存档失败: {e}"))?;
    serde_json::from_str(&content).map_err(|e| format!("解析存档失败: {e}"))
}

pub fn save(app: &AppHandle, data: &AppData) -> Result<(), String> {
    let path = data_path(app)?;
    let content =
        serde_json::to_string_pretty(data).map_err(|e| format!("序列化存档失败: {e}"))?;
    fs::write(&path, content).map_err(|e| format!("写入存档失败: {e}"))
}

pub fn load_auth(app: &AppHandle) -> Result<Option<AuthState>, String> {
    let path = auth_path(app)?;
    if !path.exists() {
        return Ok(None);
    }
    let content = fs::read_to_string(&path).map_err(|e| format!("读取登录态失败: {e}"))?;
    let auth = serde_json::from_str(&content).map_err(|e| format!("解析登录态失败: {e}"))?;
    Ok(Some(auth))
}

pub fn save_auth(app: &AppHandle, auth: &AuthState) -> Result<(), String> {
    let path = auth_path(app)?;
    let content =
        serde_json::to_string_pretty(auth).map_err(|e| format!("序列化登录态失败: {e}"))?;
    fs::write(&path, content).map_err(|e| format!("写入登录态失败: {e}"))
}

pub fn clear_auth(app: &AppHandle) -> Result<(), String> {
    let path = auth_path(app)?;
    if path.exists() {
        fs::remove_file(&path).map_err(|e| format!("清除登录态失败: {e}"))?;
    }
    Ok(())
}

pub fn level_from_exp(exp: i32) -> i32 {
    let mut level = 1i32;
    let mut threshold = 50.0;
    let mut accumulated = 0.0;
    while exp as f64 >= accumulated + threshold {
        accumulated += threshold;
        level += 1;
        threshold = 50.0 * (level as f64).powf(1.5);
    }
    level
}

pub fn exp_progress(exp: i32, level: i32) -> f64 {
    let mut accumulated = 0.0;
    let mut threshold = 50.0;
    for _ in 1..level {
        accumulated += threshold;
        threshold = 50.0 * ((level - 1).max(1) as f64).powf(1.5);
    }
    let next_threshold = 50.0 * (level as f64).powf(1.5);
    let in_level = (exp as f64) - accumulated;
    ((in_level / next_threshold) * 100.0).clamp(0.0, 100.0)
}

pub fn pick_quote(mood: &str, level: i32) -> String {
    let pools = quote_pools();
    let hour = Local::now().hour();
    let effective_mood = if hour >= 22 || hour < 6 {
        "sleepy"
    } else {
        mood
    };

    let pool = pools
        .get(effective_mood)
        .or_else(|| pools.get("normal"))
        .filter(|p| !p.is_empty())
        .cloned()
        .unwrap_or_else(|| vec!["我在这里陪你！".into()]);

    let idx = (level as usize + hour as usize) % pool.len();
    pool[idx].clone()
}

pub fn today_str() -> String {
    Local::now().format("%Y-%m-%d").to_string()
}

pub fn apply_daily_bonus(data: &mut AppData) -> bool {
    let today = today_str();
    if data.progression.last_daily_bonus_date.as_deref() == Some(&today) {
        return false;
    }
    data.progression.last_daily_bonus_date = Some(today);
    data.progression.exp += 20;
    data.progression.level = level_from_exp(data.progression.exp);
    true
}

pub fn parse_date(s: &str) -> Option<NaiveDate> {
    NaiveDate::parse_from_str(s, "%Y-%m-%d").ok()
}

#[cfg(target_os = "windows")]
pub fn set_autostart(enabled: bool) -> Result<(), String> {
    use std::env;
    use std::process::Command;

    let exe = env::current_exe().map_err(|e| format!("无法获取程序路径: {e}"))?;
    let value = format!("\"{}\"", exe.display());
    let key = r"HKCU\Software\Microsoft\Windows\CurrentVersion\Run";

    let status = if enabled {
        Command::new("reg")
            .args([
                "add",
                key,
                "/v",
                "DeskRobot",
                "/t",
                "REG_SZ",
                "/d",
                &value,
                "/f",
            ])
            .status()
    } else {
        Command::new("reg")
            .args(["delete", key, "/v", "DeskRobot", "/f"])
            .status()
    }
    .map_err(|e| format!("设置开机自启失败: {e}"))?;

    if !status.success() && enabled {
        return Err("注册表写入失败，无法启用开机自启".into());
    }
    Ok(())
}

#[cfg(not(target_os = "windows"))]
pub fn set_autostart(_enabled: bool) -> Result<(), String> {
    Err("当前平台暂不支持开机自启".into())
}
