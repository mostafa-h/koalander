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
  const port = options.port ?? Number(process.env.E2E_PORT ?? 8790);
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

/** Records what the desktop looks like when the app cannot be reached. */
function diagnoseWindows() {
  const powershell = (script) => {
    try {
      return execFileSync('powershell', ['-NoProfile', '-Command', script], { encoding: 'utf8' });
    } catch (error) {
      return String(error);
    }
  };
  fs.mkdirSync('test-results', { recursive: true });
  console.error(powershell("Get-CimInstance Win32_Process | Where-Object { $_.Name -match 'koalander|msedgewebview2' } | Format-List Name,ProcessId,CommandLine | Out-String -Width 4000"));
  console.error(powershell('Get-NetTCPConnection -State Listen | Select-Object LocalAddress,LocalPort,OwningProcess | Out-String'));
  console.error(powershell("Get-WinEvent -FilterHashtable @{LogName='Application';Level=2} -MaxEvents 5 | Format-List TimeCreated,ProviderName,Message | Out-String"));
  console.error(
    powershell(
      `Add-Type -AssemblyName System.Windows.Forms,System.Drawing; $b=[Windows.Forms.Screen]::PrimaryScreen.Bounds; $i=New-Object Drawing.Bitmap $b.Width,$b.Height; [Drawing.Graphics]::FromImage($i).CopyFromScreen($b.Location,[Drawing.Point]::Empty,$b.Size); $i.Save("$PWD/test-results/desktop.png")`,
    ),
  );
}

/** The widgets on the desktop are pages too, in any order, and have no address until they begin to load. */
async function findCalendar(context) {
  for (let i = 0; i < 100; i++) {
    const page = context.pages().find((p) => p.url().startsWith('http') && !p.url().includes('/desktop-'));
    if (page) return page;
    await new Promise((resolve) => setTimeout(resolve, 150));
  }
  throw new Error(`There is no calendar among: ${context.pages().map((p) => p.url()).join(', ')}`);
}

async function windowsTarget() {
  const exe = path.join(root, 'src-tauri', 'target', 'release', 'koalander.exe');
  return {
    async start() {
      const app = spawn(exe, [], { stdio: 'inherit' });
      let browser;
      for (let attempt = 0; !browser; attempt++) {
        try {
          browser = await chromium.connectOverCDP('http://127.0.0.1:9222');
        } catch (error) {
          if (attempt >= 30) {
            console.error('app exit code:', app.exitCode);
            diagnoseWindows();
            app.kill();
            throw error;
          }
          await new Promise((resolve) => setTimeout(resolve, 1000));
        }
      }
      const context = browser.contexts()[0];
      const page = await findCalendar(context);
      return {
        page,
        context,
        hasEnded: () => app.exitCode !== null,
        /** Starts the app a second time, as a person would who does not see it. */
        openAgain: () => spawn(exe, [], { stdio: 'inherit' }),
        async stop() {
          await browser.close().catch(() => undefined);
          if (app.exitCode !== null) return;
          // Ends only the process tree started above.
          execFileSync('taskkill', ['/PID', String(app.pid), '/T', '/F']);
          await new Promise((resolve) => setTimeout(resolve, 2000));
        },
      };
    },
    dispose() {},
  };
}

module.exports = { findCalendar, createTarget: (name, options) => (name === 'windows' ? windowsTarget() : webTarget(options)) };
