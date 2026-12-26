#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

mod desktop_widgets;

use tauri::{Manager, WindowEvent};

fn main() {
    tauri::Builder::default()
        // The database allows one open connection, so a second launch focuses the first window.
        .plugin(tauri_plugin_single_instance::init(|app, _args, _cwd| {
            if let Some(window) = app.get_webview_window("main") {
                let _ = window.unminimize();
                let _ = window.set_focus();
            }
        }))
        .invoke_handler(tauri::generate_handler![desktop_widgets::show_desktop_widget])
        .on_window_event(|window, event| {
            // Until there is an icon beside the Windows clock, nothing could bring the calendar back.
            if window.label() == "main" && matches!(event, WindowEvent::Destroyed) {
                window.app_handle().exit(0);
            }
        })
        .run(tauri::generate_context!())
        .expect("failed to start Koalander");
}
