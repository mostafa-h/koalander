//! The clock and the date on the desktop: see-through windows without a frame that stay behind the others.
//! Still a trial: see "Windows desktop widgets" in DEVELOPMENT_PLAN.md.

use std::fs;
use std::sync::atomic::{AtomicBool, Ordering};
use std::thread;
use std::time::Duration;

use tauri::{AppHandle, Manager, PhysicalPosition, PhysicalSize, WebviewWindow, WebviewWindowBuilder, Window};

/// The windows in tauri.conf.json that are widgets, from the top of the screen down.
const WIDGETS: [&str; 2] = ["clock", "date"];
/// Space between the widgets and the edges of the screen.
const MARGIN: f64 = 40.0;
/// Space between one widget and the next.
const GAP: f64 = 24.0;
/// One line for each widget: its name, then its place and size in the pixels of the screens.
const PLACES: &str = "desktop-widgets.txt";
/// A widget with less than this on any screen could not be dragged back.
const REACH: i32 = 24;
/// Whether each widget stands where it belongs, so that its place can be remembered.
static PLACED: [AtomicBool; WIDGETS.len()] = [const { AtomicBool::new(false) }; WIDGETS.len()];
/// Whether the places are about to be written.
static WAITING: AtomicBool = AtomicBool::new(false);
/// The page has a background of its own until it is told otherwise.
const SEE_THROUGH: &str = "addEventListener('DOMContentLoaded', () => document.documentElement.style.setProperty('--background', 'transparent'))";

/// Async, because opening a window from an ordinary command would freeze the app on Windows.
#[tauri::command]
pub async fn show_desktop_widget(app: AppHandle, name: String, on: bool) -> tauri::Result<()> {
    let Some(index) = WIDGETS.iter().position(|widget| *widget == name) else {
        return Ok(());
    };
    match (app.get_webview_window(&name), on) {
        (Some(window), false) => {
            save(&app);
            PLACED[index].store(false, Ordering::Relaxed);
            window.close()
        }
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
    if let Some(place) = places(app)[index].filter(|place| is_reachable(&window, place)) {
        // First the place: a screen with another scale changes the size.
        window.set_position(PhysicalPosition::new(place.x, place.y))?;
        window.set_size(PhysicalSize::new(place.width, place.height))?;
    }
    PLACED[index].store(true, Ordering::Relaxed);
    let widget = window.clone();
    window.run_on_main_thread(move || tie_to_desktop(&widget, index))
}

#[derive(Clone, Copy, Debug, PartialEq)]
struct Place {
    x: i32,
    y: i32,
    width: u32,
    height: u32,
}

type Places = [Option<Place>; WIDGETS.len()];

/// A widget was dragged or resized. Written a moment later, because dragging tells of every step.
pub fn remember(window: &Window) {
    let is_placed = WIDGETS.iter().position(|widget| *widget == window.label()).is_some_and(|index| PLACED[index].load(Ordering::Relaxed));
    if !is_placed || WAITING.swap(true, Ordering::Relaxed) {
        return;
    }
    let app = window.app_handle().clone();
    thread::spawn(move || {
        thread::sleep(Duration::from_millis(400));
        WAITING.store(false, Ordering::Relaxed);
        save(&app);
    });
}

/// Keeps where the open widgets are, and what is known of the others.
fn save(app: &AppHandle) {
    let mut all = places(app);
    for (index, label) in WIDGETS.iter().enumerate() {
        let Some(window) = app.get_webview_window(label).filter(|_| PLACED[index].load(Ordering::Relaxed)) else { continue };
        if let (Ok(at), Ok(size), Ok(false)) = (window.outer_position(), window.inner_size(), window.is_minimized()) {
            all[index] = Some(Place { x: at.x, y: at.y, width: size.width, height: size.height });
        }
    }
    let Ok(folder) = app.path().app_local_data_dir() else { return };
    if let Err(error) = fs::create_dir_all(&folder).and_then(|()| fs::write(folder.join(PLACES), write(&all))) {
        eprintln!("The places of the widgets were not kept: {error}");
    }
}

fn places(app: &AppHandle) -> Places {
    let text = app.path().app_local_data_dir().ok().and_then(|folder| fs::read_to_string(folder.join(PLACES)).ok());
    read(&text.unwrap_or_default())
}

fn write(places: &Places) -> String {
    let line = |(name, place): (&&str, &Option<Place>)| place.map(|Place { x, y, width, height }| format!("{name} {x} {y} {width} {height}\n"));
    WIDGETS.iter().zip(places).filter_map(line).collect()
}

/// Leaves out what makes no sense.
fn read(text: &str) -> Places {
    WIDGETS.map(|name| {
        text.lines().find_map(|line| {
            let mut parts = line.strip_prefix(name)?.split_whitespace();
            let place = Place { x: parts.next()?.parse().ok()?, y: parts.next()?.parse().ok()?, width: parts.next()?.parse().ok()?, height: parts.next()?.parse().ok()? };
            (place.width > 0 && place.height > 0).then_some(place)
        })
    })
}

/// Whether enough of it is on a screen. One that hangs over an edge stays there, but a screen can be gone.
fn is_reachable(window: &WebviewWindow, place: &Place) -> bool {
    window.available_monitors().unwrap_or_default().iter().any(|screen| {
        let area = screen.work_area();
        let shared = |from: i32, length: u32, start: i32, room: u32| (from + length as i32).min(start + room as i32) - from.max(start);
        shared(place.x, place.width, area.position.x, area.size.width) >= REACH && shared(place.y, place.height, area.position.y, area.size.height) >= REACH
    })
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
