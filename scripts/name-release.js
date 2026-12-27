// Copies what was just built to release/, named by version, commit and system: koalander-0.1.0-a759521-windows.exe
// Use: node scripts/name-release.js windows|android
const { execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const { version } = require('../package.json');
const { version: windows } = require('../src-tauri/tauri.conf.json');
const { version: phones } = require('../app.json').expo;
const rust = /^version = "(.+)"/m.exec(fs.readFileSync(path.join(root, 'src-tauri/Cargo.toml'), 'utf8'))?.[1];
if (new Set([version, windows, phones, rust]).size > 1) throw new Error(`The versions differ: package.json ${version}, tauri.conf.json ${windows}, app.json ${phones}, Cargo.toml ${rust}`);

const apks = 'android/app/build/outputs/apk/release';
const BUILT = {
  windows: `src-tauri/target/release/bundle/nsis/Koalander_${version}_x64-setup.exe`,
  // The one from slim-android.sh, if that was run.
  android: `${apks}/${fs.existsSync(path.join(root, apks, 'app-phone.apk')) ? 'app-phone' : 'app-release'}.apk`,
};
const system = process.argv[2];
if (!Object.hasOwn(BUILT, system)) throw new Error(`Say which: ${Object.keys(BUILT).join(' or ')}`);

const commit = execFileSync('git', ['rev-parse', '--short=7', 'HEAD'], { cwd: root, encoding: 'utf8' }).trim();
const name = `koalander-${version}-${commit}-${system}`;
const file = path.join(root, 'release', name + path.extname(BUILT[system]));
fs.mkdirSync(path.dirname(file), { recursive: true });
fs.copyFileSync(path.join(root, BUILT[system]), file);
console.log(file);
// For the name of the download on GitHub.
if (process.env.GITHUB_OUTPUT) fs.appendFileSync(process.env.GITHUB_OUTPUT, `name=${name}\n`);
