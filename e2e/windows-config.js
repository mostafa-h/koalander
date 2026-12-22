// Prints a Tauri config that opens a debugging port, so tests can drive the window. Never used for the installer:
// Tauri ignores WEBVIEW2_ADDITIONAL_BROWSER_ARGUMENTS because it sets its own browser arguments.
const { app } = require('../src-tauri/tauri.conf.json');

// Setting any argument replaces Tauri's defaults, so the first one repeats them.
const additionalBrowserArgs = '--disable-features=msWebOOUI,msPdfOOUI,msSmartScreenProtection --remote-debugging-port=9222';
console.log(JSON.stringify({ build: { beforeBuildCommand: '' }, app: { windows: app.windows.map((window) => ({ ...window, additionalBrowserArgs })) } }));
