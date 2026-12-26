//! The clock on the desktop: a see-through window without a frame that stays behind the others.
//! Still a trial: see "Windows desktop widgets" in DEVELOPMENT_PLAN.md.

use tauri::{AppHandle, Manager, WebviewWindow, WebviewWindowBuilder};

pub const LABEL: &str = "clock";
/// Space between the clock and the edges of the screen.
const MARGIN: f64 = 40.0;
/// The page has a background of its own until it is told otherwise.
const SEE_THROUGH: &str = "addEventListener('DOMContentLoaded', () => document.documentElement.style.setProperty('--background', 'transparent'))";

/// How the clock is kept on the desktop. The trial compares them; only the best one will stay.
#[derive(Clone, Copy, PartialEq)]
enum Layer {
    /// Belongs to the desktop, so that it comes along when Windows brings the desktop forward.
    Owned,
    /// An ordinary window that is always put behind the others.
    Bottom,
    Both,
}

fn layer() -> Layer {
    match std::env::var("KOALANDER_CLOCK_LAYER").as_deref() {
        Ok("bottom") => Layer::Bottom,
        Ok("both") => Layer::Both,
        _ => Layer::Owned,
    }
}

/// Async, because opening a window from an ordinary command would freeze the app on Windows.
#[tauri::command]
pub async fn show_desktop_clock(app: AppHandle, on: bool) -> tauri::Result<()> {
    match (app.get_webview_window(LABEL), on) {
        (Some(window), false) => window.close(),
        (None, true) => open(&app),
        _ => Ok(()),
    }
}

fn open(app: &AppHandle) -> tauri::Result<()> {
    let Some(config) = app.config().app.windows.iter().find(|window| window.label == LABEL) else {
        return Ok(());
    };
    let layer = layer();
    let mut builder = WebviewWindowBuilder::from_config(app, config)?
        .initialization_script(SEE_THROUGH)
        .always_on_bottom(layer != Layer::Owned);
    if let Some(screen) = app.primary_monitor()? {
        let area = screen.work_area();
        let scale = screen.scale_factor();
        let right = (f64::from(area.position.x) + f64::from(area.size.width)) / scale;
        builder = builder.position(right - config.width - MARGIN, f64::from(area.position.y) / scale + MARGIN);
    }
    let window = builder.build()?;
    if layer != Layer::Bottom {
        let clock = window.clone();
        window.run_on_main_thread(move || tie_to_desktop(&clock))?;
    }
    Ok(())
}

#[cfg(windows)]
fn tie_to_desktop(window: &WebviewWindow) {
    use windows::core::w;
    use windows::Win32::UI::WindowsAndMessaging::{
        FindWindowW, SetWindowLongPtrW, SetWindowPos, GWLP_HWNDPARENT, HWND_BOTTOM, SWP_NOACTIVATE, SWP_NOMOVE, SWP_NOSIZE,
    };
    let Ok(clock) = window.hwnd() else { return };
    // SAFETY: both windows exist, and this runs on the thread that made the clock.
    unsafe {
        let Ok(desktop) = FindWindowW(w!("Progman"), None) else { return };
        SetWindowLongPtrW(clock, GWLP_HWNDPARENT, desktop.0 as isize);
        let _ = SetWindowPos(clock, Some(HWND_BOTTOM), 0, 0, 0, 0, SWP_NOMOVE | SWP_NOSIZE | SWP_NOACTIVATE);
    }
}

#[cfg(not(windows))]
fn tie_to_desktop(_window: &WebviewWindow) {}
