#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

mod closing;
mod desktop_widgets;

use tauri::{Manager, WindowEvent};

fn main() {
    tauri::Builder::default()
        // The database allows one open connection, so a second launch focuses the first window.
        .plugin(tauri_plugin_single_instance::init(|app, _args, _cwd| closing::show(app)))
        .setup(|app| Ok(closing::start(app)?))
        .invoke_handler(tauri::generate_handler![desktop_widgets::show_desktop_widget, closing::set_on_close, closing::leave])
        .on_window_event(|window, event| {
            if window.label() != "main" {
                if matches!(event, WindowEvent::Moved(_) | WindowEvent::Resized(_)) {
                    desktop_widgets::remember(window);
                }
                return;
            }
            match event {
                WindowEvent::CloseRequested { api, .. } => closing::on_close(window.app_handle(), api),
                // The widgets do not outlive the app.
                WindowEvent::Destroyed => window.app_handle().exit(0),
                _ => {}
            }
        })
        .run(tauri::generate_context!())
        .expect("failed to start Koalander");
}
