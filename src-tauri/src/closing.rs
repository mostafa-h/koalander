//! What closing the calendar does, and the icon beside the Windows clock that brings it back.

use std::sync::Mutex;

use tauri::menu::{Menu, MenuItem};
use tauri::tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent};
use tauri::{App, AppHandle, CloseRequestApi, Manager, State, Wry};

const MAIN: &str = "main";
/// Heard by desktopWindow.web.ts.
const ASK: &str = "dispatchEvent(new Event('koalander-close'))";

pub struct Closing {
    /// "ask", "stay" or "quit". Until the page has said so, nobody could answer a question, so the app quits.
    choice: Mutex<String>,
    open: MenuItem<Wry>,
    quit: MenuItem<Wry>,
}

/// Puts the icon beside the Windows clock.
pub fn start(app: &App) -> tauri::Result<()> {
    let open = MenuItem::with_id(app, "open", "Open Koalander", true, None::<&str>)?;
    let quit = MenuItem::with_id(app, "quit", "Quit", true, None::<&str>)?;
    let mut icon = TrayIconBuilder::new()
        .tooltip("Koalander")
        .menu(&Menu::with_items(app, &[&open, &quit])?)
        .show_menu_on_left_click(false)
        .on_menu_event(|app, event| match event.id().as_ref() {
            "open" => show(app),
            "quit" => app.exit(0),
            _ => {}
        })
        .on_tray_icon_event(|icon, event| {
            if let TrayIconEvent::Click { button: MouseButton::Left, button_state: MouseButtonState::Up, .. } = event {
                show(icon.app_handle());
            }
        });
    if let Some(picture) = app.default_window_icon() {
        icon = icon.icon(picture.clone());
    }
    icon.build(app)?;
    app.manage(Closing { choice: Mutex::new("quit".into()), open, quit });
    Ok(())
}

/// Brings the calendar to the front, from wherever it is.
pub fn show(app: &AppHandle) {
    if let Some(window) = app.get_webview_window(MAIN) {
        let _ = window.show();
        let _ = window.unminimize();
        let _ = window.set_focus();
    }
}

/// The person closed the calendar: with its button, the taskbar or Alt+F4.
pub fn on_close(app: &AppHandle, request: &CloseRequestApi) {
    let choice = match app.state::<Closing>().choice.lock() {
        Ok(choice) => choice.clone(),
        Err(_) => return,
    };
    let Some(window) = app.get_webview_window(MAIN) else { return };
    match choice.as_str() {
        "stay" => {
            request.prevent_close();
            let _ = window.hide();
        }
        "ask" if window.eval(ASK).is_ok() => {
            request.prevent_close();
            show(app);
        }
        _ => {}
    }
}

/// The choice in the settings, and the menu in the language of the app.
#[tauri::command]
pub fn set_on_close(closing: State<'_, Closing>, choice: String, open: String, quit: String) -> tauri::Result<()> {
    if let Ok(mut current) = closing.choice.lock() {
        *current = choice;
    }
    closing.open.set_text(open)?;
    closing.quit.set_text(quit)
}

/// The answer to the question.
#[tauri::command]
pub fn leave(app: AppHandle, quit: bool) -> tauri::Result<()> {
    if quit {
        app.exit(0);
        return Ok(());
    }
    app.get_webview_window(MAIN).map_or(Ok(()), |window| window.hide())
}
