//! The clock and the date on the desktop: see-through windows without a frame that stay behind the others.
//! Still a trial: see "Windows desktop widgets" in DEVELOPMENT_PLAN.md.

use tauri::{AppHandle, Manager, WebviewWindowBuilder};

/// The windows in tauri.conf.json that are widgets, from the top of the screen down.
const WIDGETS: [&str; 2] = ["clock", "date"];
/// Space between the widgets and the edges of the screen.
const MARGIN: f64 = 40.0;
/// Space between one widget and the next.
const GAP: f64 = 24.0;
/// The page has a background of its own until it is told otherwise.
const SEE_THROUGH: &str = "addEventListener('DOMContentLoaded', () => document.documentElement.style.setProperty('--background', 'transparent'))";

/// Async, because opening a window from an ordinary command would freeze the app on Windows.
#[tauri::command]
pub async fn show_desktop_widget(app: AppHandle, name: String, on: bool) -> tauri::Result<()> {
    let Some(index) = WIDGETS.iter().position(|widget| *widget == name) else {
        return Ok(());
    };
    match (app.get_webview_window(&name), on) {
        (Some(window), false) => window.close(),
        (None, true) => open(&app, index),
        _ => Ok(()),
    }
}

fn open(app: &AppHandle, index: usize) -> tauri::Result<()> {
    let find = |label: &str| app.config().app.windows.iter().find(|window| window.label == label);
    let Some(config) = find(WIDGETS[index]) else {
        return Ok(());
    };
    // Each has a place of its own, whether the others are there or not.
    let above: f64 = WIDGETS[..index].iter().filter_map(|label| find(label)).map(|window| window.height + GAP).sum();
    let mut builder = WebviewWindowBuilder::from_config(app, config)?
        .initialization_script(SEE_THROUGH);
    if let Some(screen) = app.primary_monitor()? {
        let area = screen.work_area();
        let scale = screen.scale_factor();
        let right = (f64::from(area.position.x) + f64::from(area.size.width)) / scale;
        builder = builder.position(right - config.width - MARGIN, f64::from(area.position.y) / scale + MARGIN + above);
    }
    let window = builder.build()?;
    let widget = window.clone();
    window.run_on_main_thread(move || tie_to_desktop(&widget, index))
}

#[cfg(windows)]
use on_windows::tie_to_desktop;

#[cfg(not(windows))]
fn tie_to_desktop(_window: &tauri::WebviewWindow, _index: usize) {}

#[cfg(windows)]
mod on_windows {
    use std::ffi::c_void;
    use std::sync::atomic::{AtomicPtr, Ordering};
    use std::sync::Once;

    use tauri::WebviewWindow;
    use windows::core::w;
    use windows::Win32::Foundation::HWND;
    use windows::Win32::UI::Accessibility::{SetWinEventHook, HWINEVENTHOOK};
    use windows::Win32::UI::WindowsAndMessaging::{
        FindWindowW, GetClassNameW, IsWindow, SetWindowLongPtrW, SetWindowPos, EVENT_SYSTEM_FOREGROUND, GWLP_HWNDPARENT,
        HWND_BOTTOM, SWP_NOACTIVATE, SWP_NOMOVE, SWP_NOSIZE, WINEVENT_OUTOFCONTEXT,
    };

    use super::WIDGETS;

    static OPEN: [AtomicPtr<c_void>; WIDGETS.len()] = [const { AtomicPtr::new(std::ptr::null_mut()) }; WIDGETS.len()];
    static FOLLOW: Once = Once::new();

    /// Makes a widget belong to the desktop, so that it comes along when Windows brings the desktop forward.
    /// A window that is merely "always on bottom" vanishes with "Show desktop".
    pub fn tie_to_desktop(window: &WebviewWindow, index: usize) {
        let Ok(widget) = window.hwnd() else { return };
        OPEN[index].store(widget.0, Ordering::Relaxed);
        // SAFETY: both windows exist, and this runs on the main thread, which made the widget and handles events.
        unsafe {
            if let Ok(desktop) = FindWindowW(w!("Progman"), None) {
                SetWindowLongPtrW(widget, GWLP_HWNDPARENT, desktop.0 as isize);
            }
            put_behind(widget);
            FOLLOW.call_once(|| {
                SetWinEventHook(EVENT_SYSTEM_FOREGROUND, EVENT_SYSTEM_FOREGROUND, None, Some(on_foreground), 0, 0, WINEVENT_OUTOFCONTEXT);
            });
        }
    }

    unsafe fn put_behind(widget: HWND) {
        let _ = SetWindowPos(widget, Some(HWND_BOTTOM), 0, 0, 0, 0, SWP_NOMOVE | SWP_NOSIZE | SWP_NOACTIVATE);
    }

    /// Another window was brought forward. After "Show desktop" the widgets may still be in front, so they go behind again.
    unsafe extern "system" fn on_foreground(_: HWINEVENTHOOK, _: u32, front: HWND, _: i32, _: i32, _: u32, _: u32) {
        let widgets = OPEN.each_ref().map(|widget| HWND(widget.load(Ordering::Relaxed)));
        if is_desktop(front) || widgets.contains(&front) {
            return;
        }
        for widget in widgets {
            if IsWindow(Some(widget)).as_bool() {
                put_behind(widget);
            }
        }
    }

    unsafe fn is_desktop(window: HWND) -> bool {
        let mut name = [0u16; 32];
        let length = GetClassNameW(window, &mut name);
        let name = String::from_utf16_lossy(&name[..length.max(0) as usize]);
        name == "Progman" || name == "WorkerW"
    }
}
