mod storage;



use std::path::PathBuf;

use storage::{

    apply_daily_bonus, clear_auth, exp_progress, level_from_exp, load, load_auth, pick_quote,

    save, save_auth, set_autostart, AppData, AppSettings, AuthState,

};

use tauri::{

    menu::{Menu, MenuItem},

    tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent},

    AppHandle, Emitter, Manager, PhysicalPosition, Position, WindowEvent,

};



#[derive(serde::Serialize)]

#[serde(rename_all = "camelCase")]

struct AppDataView {

    pet: storage::PetState,

    progression: storage::Progression,

    settings: AppSettings,

    exp_progress: f64,

}



fn to_view(data: AppData) -> AppDataView {

    let exp_progress = exp_progress(data.progression.exp, data.progression.level);

    AppDataView {

        pet: data.pet,

        progression: data.progression,

        settings: data.settings,

        exp_progress,

    }

}



#[tauri::command]

fn get_app_data(app: AppHandle) -> Result<AppDataView, String> {

    let mut data = load(&app)?;

    if apply_daily_bonus(&mut data) {

        save(&app, &data)?;

    }

    data.pet.scale = data.settings.pet_scale;

    Ok(to_view(data))

}



#[tauri::command]

fn save_pet_position(app: AppHandle, x: i32, y: i32) -> Result<(), String> {

    let mut data = load(&app)?;

    data.pet.position_x = x;

    data.pet.position_y = y;

    save(&app, &data)

}



#[tauri::command]

fn add_exp(app: AppHandle, amount: i32, reason: String) -> Result<AppDataView, String> {

    if amount <= 0 {

        return Err(format!("EXP 必须大于 0, reason={reason}"));

    }

    let mut data = load(&app)?;

    data.progression.exp += amount;

    data.progression.level = level_from_exp(data.progression.exp);

    save(&app, &data)?;

    let _ = app.emit("exp-gained", serde_json::json!({ "amount": amount, "reason": reason }));

    Ok(to_view(data))

}



#[tauri::command]

fn tick_companion_minute(app: AppHandle) -> Result<AppDataView, String> {

    let mut data = load(&app)?;

    data.progression.total_companion_minutes += 1;

    data.progression.exp += 1;

    data.progression.level = level_from_exp(data.progression.exp);

    save(&app, &data)?;

    Ok(to_view(data))

}



#[tauri::command]

fn pick_dialogue(app: AppHandle) -> Result<String, String> {

    let data = load(&app)?;

    Ok(pick_quote(&data.pet.mood, data.progression.level))

}



#[tauri::command]

fn set_pet_mood(app: AppHandle, mood: String) -> Result<(), String> {

    let mut data = load(&app)?;

    data.pet.mood = mood;

    save(&app, &data)

}



#[tauri::command]

fn save_settings(app: AppHandle, settings: AppSettings) -> Result<AppDataView, String> {

    let mut data = load(&app)?;

    data.settings = settings.clone();

    data.pet.scale = settings.pet_scale;

    save(&app, &data)?;



    set_autostart(settings.autostart)?;



    if let Some(window) = app.get_webview_window("pet") {

        window

            .set_always_on_top(settings.always_on_top)

            .map_err(|e| format!("设置置顶失败: {e}"))?;

    }



    Ok(to_view(data))

}



#[tauri::command]

fn complete_first_launch(app: AppHandle) -> Result<AppDataView, String> {

    let mut data = load(&app)?;

    data.settings.first_launch_done = true;

    save(&app, &data)?;

    Ok(to_view(data))

}



#[tauri::command]

fn apply_skin(app: AppHandle, source_path: String) -> Result<AppDataView, String> {

    let src = PathBuf::from(&source_path);

    if !src.exists() {

        return Err(format!("皮肤文件不存在: {source_path}"));

    }

    let ext = src

        .extension()

        .and_then(|e| e.to_str())

        .unwrap_or("png")

        .to_lowercase();

    if !["png", "gif", "jpg", "jpeg", "webp", "svg"].contains(&ext.as_str()) {

        return Err(format!("不支持的皮肤格式: {ext}"));

    }



    let dir = app

        .path()

        .app_data_dir()

        .map_err(|e| format!("无法获取数据目录: {e}"))?

        .join("skins");

    std::fs::create_dir_all(&dir).map_err(|e| format!("创建皮肤目录失败: {e}"))?;

    let dest = dir.join(format!("custom.{ext}"));

    std::fs::copy(&src, &dest).map_err(|e| format!("复制皮肤失败: {e}"))?;



    let mut data = load(&app)?;

    data.pet.skin_path = dest.to_string_lossy().to_string();

    save(&app, &data)?;

    Ok(to_view(data))

}



#[tauri::command]

fn reset_skin(app: AppHandle) -> Result<AppDataView, String> {

    let mut data = load(&app)?;

    data.pet.skin_path = "default".into();

    save(&app, &data)?;

    Ok(to_view(data))

}



#[tauri::command]

fn save_auth_state(app: AppHandle, auth: AuthState) -> Result<(), String> {

    save_auth(&app, &auth)

}



#[tauri::command]

fn get_auth_state(app: AppHandle) -> Result<Option<AuthState>, String> {

    load_auth(&app)

}



#[tauri::command]

fn clear_auth_state(app: AppHandle) -> Result<(), String> {

    clear_auth(&app)

}



#[tauri::command]

fn open_settings(app: AppHandle) -> Result<(), String> {
    let window = app
        .get_webview_window("settings")
        .ok_or("设置窗口未配置")?;
    window.show().map_err(|e| format!("显示设置窗口失败: {e}"))?;
    window
        .set_focus()
        .map_err(|e| format!("聚焦设置窗口失败: {e}"))?;
    Ok(())
}



fn toggle_pet_window(app: &AppHandle) {

    if let Some(window) = app.get_webview_window("pet") {

        if window.is_visible().unwrap_or(true) {

            let _ = window.hide();

        } else {

            let _ = window.show();

            let _ = window.set_focus();

        }

    }

}



#[cfg_attr(mobile, tauri::mobile_entry_point)]

pub fn run() {

    tauri::Builder::default()

        .plugin(tauri_plugin_opener::init())

        .plugin(tauri_plugin_dialog::init())

        .setup(|app| {

            let show_i = MenuItem::with_id(app, "show", "显示/隐藏", true, None::<&str>)?;

            let settings_i = MenuItem::with_id(app, "settings", "设置", true, None::<&str>)?;

            let quit_i = MenuItem::with_id(app, "quit", "退出", true, None::<&str>)?;

            let menu = Menu::with_items(app, &[&show_i, &settings_i, &quit_i])?;



            let icon = app.default_window_icon().cloned();

            let _tray = TrayIconBuilder::new()

                .icon(icon.unwrap())

                .menu(&menu)

                .tooltip("DeskRobot")

                .on_menu_event(|app, event| match event.id.as_ref() {

                    "show" => toggle_pet_window(app),

                    "settings" => {

                        let _ = open_settings(app.clone());

                    }

                    "quit" => app.exit(0),

                    _ => {}

                })

                .on_tray_icon_event(|tray, event| {

                    if let TrayIconEvent::Click {

                        button: MouseButton::Left,

                        button_state: MouseButtonState::Up,

                        ..

                    } = event

                    {

                        toggle_pet_window(tray.app_handle());

                    }

                })

                .build(app)?;



            if let Some(window) = app.get_webview_window("pet") {

                if let Ok(data) = load(app.handle()) {

                    let _ = window.set_always_on_top(data.settings.always_on_top);
                    let _ = window.set_shadow(false);
                    let _ = window.set_position(Position::Physical(PhysicalPosition::new(

                        data.pet.position_x,

                        data.pet.position_y,

                    )));

                }

            }



            Ok(())

        })

        .on_window_event(|window, event| {

            match event {

                WindowEvent::Moved(position) => {

                    if window.label() != "pet" {

                        return;

                    }

                    let app = window.app_handle();

                    if let Ok(mut data) = load(&app) {

                        data.pet.position_x = position.x;

                        data.pet.position_y = position.y;

                        let _ = save(&app, &data);

                    }

                }

                WindowEvent::CloseRequested { api, .. } => {
                    match window.label() {
                        "pet" => {
                            api.prevent_close();
                            let _ = window.hide();
                        }
                        "settings" => {
                            api.prevent_close();
                            let _ = window.hide();
                            if let Some(pet) = window.app_handle().get_webview_window("pet") {
                                let _ = pet.show();
                                let _ = pet.set_focus();
                            }
                        }
                        _ => {}
                    }
                }

                _ => {}

            }

        })

        .invoke_handler(tauri::generate_handler![

            get_app_data,

            save_pet_position,

            add_exp,

            tick_companion_minute,

            pick_dialogue,

            set_pet_mood,

            save_settings,

            complete_first_launch,

            apply_skin,

            reset_skin,

            save_auth_state,

            get_auth_state,

            clear_auth_state,

            open_settings,

        ])

        .run(tauri::generate_context!())

        .expect("error while running tauri application");

}


