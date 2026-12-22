// Starts the built app and returns { page, stop }. Calling start again reuses the same saved data.
const { spawn, execFileSync } = require('child_process');
const fs = require('fs');
const http = require('http');
const os = require('os');
const path = require('path');
const { chromium } = require('playwright');

const root = path.join(__dirname, '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.wasm': 'application/wasm', '.css': 'text/css', '.png': 'image/png', '.ttf': 'font/ttf' };

function serve(port) {
  const dist = path.join(root, 'dist');
  const server = http.createServer((req, res) => {
    let file = path.join(dist, decodeURIComponent(req.url.split('?')[0]));
    if (!file.startsWith(dist) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) file = path.join(dist, 'index.html');
    res.setHeader('content-type', TYPES[path.extname(file)] || 'application/octet-stream');
    fs.createReadStream(file).pipe(res);
  });
  return new Promise((resolve) => server.listen(port, '127.0.0.1', () => resolve(server)));
}

async function webTarget(options = {}) {
  const port = options.port ?? 8790;
  const server = await serve(port);
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'koalander-'));
  const url = `http://localhost:${port}`;
  return {
    url,
    async start() {
      // Full Chromium: the headless shell cannot persist browser file storage.
      const context = await chromium.launchPersistentContext(profile, { channel: 'chromium', acceptDownloads: true, ...options.context });
      const page = context.pages()[0] ?? (await context.newPage());
      await page.goto(url);
      return { page, context, stop: () => context.close() };
    },
    dispose() {
      server.close();
      server.closeAllConnections();
      fs.rmSync(profile, { recursive: true, force: true });
    },
  };
}

async function windowsTarget() {
  const exe = path.join(root, 'src-tauri', 'target', 'release', 'koalander.exe');
  return {
    async start() {
      const app = spawn(exe, [], { env: { ...process.env, WEBVIEW2_ADDITIONAL_BROWSER_ARGUMENTS: '--remote-debugging-port=9222' }, stdio: 'inherit' });
      let browser;
      for (let attempt = 0; !browser; attempt++) {
        try {
          browser = await chromium.connectOverCDP('http://127.0.0.1:9222');
        } catch (error) {
          if (attempt >= 30) throw error;
          await new Promise((resolve) => setTimeout(resolve, 1000));
        }
      }
      const context = browser.contexts()[0];
      const page = context.pages()[0] ?? (await context.waitForEvent('page'));
      return {
        page,
        context,
        async stop() {
          await browser.close().catch(() => undefined);
          // Ends only the process tree started above.
          execFileSync('taskkill', ['/PID', String(app.pid), '/T', '/F']);
          await new Promise((resolve) => setTimeout(resolve, 2000));
        },
      };
    },
    dispose() {},
  };
}

module.exports = { createTarget: (name, options) => (name === 'windows' ? windowsTarget() : webTarget(options)) };
