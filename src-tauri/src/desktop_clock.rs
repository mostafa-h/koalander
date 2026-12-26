//! The clock on the desktop: a see-through window without a frame that stays behind the others.
//! Still a trial: see "Windows desktop widgets" in DEVELOPMENT_PLAN.md.

use tauri::{AppHandle, Manager, WebviewWindowBuilder};

pub const LABEL: &str = "clock";
/// Space between the clock and the edges of the screen.
const MARGIN: f64 = 40.0;
/// The page has a background of its own until it is told otherwise.
const SEE_THROUGH: &str = "addEventListener('DOMContentLoaded', () => document.documentElement.style.setProperty('--background', 'transparent'))";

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
    let mut builder = WebviewWindowBuilder::from_config(app, config)?
        .initialization_script(SEE_THROUGH);
    if let Some(screen) = app.primary_monitor()? {
        let area = screen.work_area();
        let scale = screen.scale_factor();
        let right = (f64::from(area.position.x) + f64::from(area.size.width)) / scale;
        builder = builder.position(right - config.width - MARGIN, f64::from(area.position.y) / scale + MARGIN);
    }
    let window = builder.build()?;
    let clock = window.clone();
    window.run_on_main_thread(move || tie_to_desktop(&clock))
}

#[cfg(windows)]
use on_windows::tie_to_desktop;

#[cfg(not(windows))]
fn tie_to_desktop(_window: &tauri::WebviewWindow) {}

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

    static CLOCK: AtomicPtr<c_void> = AtomicPtr::new(std::ptr::null_mut());
    static FOLLOW: Once = Once::new();

    /// Makes the clock belong to the desktop, so that it comes along when Windows brings the desktop forward.
    /// A window that is merely "always on bottom" vanishes with "Show desktop".
    pub fn tie_to_desktop(window: &WebviewWindow) {
        let Ok(clock) = window.hwnd() else { return };
        CLOCK.store(clock.0, Ordering::Relaxed);
        // SAFETY: both windows exist, and this runs on the main thread, which made the clock and handles events.
        unsafe {
            if let Ok(desktop) = FindWindowW(w!("Progman"), None) {
                SetWindowLongPtrW(clock, GWLP_HWNDPARENT, desktop.0 as isize);
            }
            put_behind(clock);
            FOLLOW.call_once(|| {
                SetWinEventHook(EVENT_SYSTEM_FOREGROUND, EVENT_SYSTEM_FOREGROUND, None, Some(on_foreground), 0, 0, WINEVENT_OUTOFCONTEXT);
            });
        }
    }

    unsafe fn put_behind(clock: HWND) {
        let _ = SetWindowPos(clock, Some(HWND_BOTTOM), 0, 0, 0, 0, SWP_NOMOVE | SWP_NOSIZE | SWP_NOACTIVATE);
    }

    /// Another window was brought forward. After "Show desktop" the clock may still be in front, so it goes behind again.
    unsafe extern "system" fn on_foreground(_: HWINEVENTHOOK, _: u32, front: HWND, _: i32, _: i32, _: u32, _: u32) {
        let clock = HWND(CLOCK.load(Ordering::Relaxed));
        if IsWindow(Some(clock)).as_bool() && !is_desktop(front) {
            put_behind(clock);
        }
    }

    unsafe fn is_desktop(window: HWND) -> bool {
        let mut name = [0u16; 32];
        let length = GetClassNameW(window, &mut name);
        let name = String::from_utf16_lossy(&name[..length.max(0) as usize]);
        name == "Progman" || name == "WorkerW"
    }
}
