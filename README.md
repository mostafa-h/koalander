# Koalander

A quiet personal calendar for Android, Windows, iOS and the web. Everything is stored on your device.

One Expo codebase serves every platform. The Windows app is the web build inside a small [Tauri](https://tauri.app) window.

## Run it

Needs Node 22.

| Goal | Command |
|---|---|
| Install | `npm install` |
| Web, while developing | `npm run web` |
| Android (needs Android Studio) | `npm run android` |
| iOS (needs a Mac with Xcode) | `npm run ios` |
| Windows, while developing (needs Rust and the C++ build tools) | `npm run desktop` |
| Windows installer | `npm run build:desktop` |

For web work, Node and a browser are enough: no Android Studio, Xcode or Rust. `npm run web` opens <http://localhost:8081>.
The end-to-end web checks also need `npx playwright install chromium` once.

GitHub never builds by itself. To build and test there, open Actions → CI → Run workflow and choose a platform.
The Windows installer and Android APK then appear under Artifacts on the finished run, named by version and commit, such as `koalander-0.1.0-a759521-windows.exe`. `node scripts/name-release.js windows` (or `android`) does the same for a build of your own.
To publish, choose the branch `main` and `release`: it builds and tests both, and puts both on the Releases page. Nothing is published unless every test passes.
The version stands in `package.json`, `app.json`, `src-tauri/tauri.conf.json` and `src-tauri/Cargo.toml`, which have to agree.

### Signing and size

The Windows installer is not signed. GitHub signs the APK with the app's own key (`scripts/sign-android.sh`), from two repository secrets: `ANDROID_KEYSTORE_BASE64`, the key file as base64, and `ANDROID_KEYSTORE_PASSWORD`. The key is named `koalander`. Never commit it, and keep copies: without it, no update can be installed over the app.
An APK built on your own computer has the public test key and is for testing only. Android does not install one over the other.

The published APK is for phones with ARM processors. `scripts/slim-android.sh` makes it from the tested one by leaving out the code for the emulator, and the build compresses what is inside.

## Check it

| What | Command |
|---|---|
| Types, lint, unit tests | `npm run typecheck`, `npm run lint`, `npm test` |
| The built web app, used like a person would | `npm run build:web`, then `node e2e/run.js web` |
| Speed with 5,000 events | `node e2e/performance.js` |
| The Windows app | see the `windows` job in `.github/workflows/ci.yml` |
| The Android app, on a running emulator with the app installed | `sh e2e/android/run.sh` |

## How it is organised

```text
src/app/         screens (Expo Router)
src/components/  what you see
src/features/    logic and hooks for each area
src/database/    SQLite driver, migrations, repositories
src/services/    everything that differs between platforms (`*.web.ts` for browsers)
src/store/       screen state (Zustand)
src/theme/       colors, type, spacing
src-tauri/       the Windows window
```

Rules worth knowing:

- Data flows screen → feature hook → repository → SQLite. Screens never touch SQL.
- Days are `yyyy-MM-dd` text and moments are UTC milliseconds. Move between days with `shiftDay`, never by adding 24 hours.
- Every visible word goes in `src/i18n/en.ts` and `fa.ts`. Use `start`/`end` in styles, never `left`/`right`.
- Months and years go through `calendarSystem.ts`; never assume Gregorian months.
- The koala is drawn in `assets/koala.json`. After editing it, run `node scripts/make-icons.js` for the logos and icons, then `npx tauri icon assets/desktop-icon.png` for Windows.
- Palettes are pairs of colors in `assets/palettes.json`, and the app icons are in `assets/icons.json`. After changing the icons, run `node scripts/make-icons.js`. New entries need names in `src/i18n`.
- Occasion lists for import and sync: see `docs/occasions-format.md`.
- The clock and dial fonts are made by `scripts/make-fonts.py`, which also holds the outlines of the Koalander digits.
- `TimeFace.tsx` and `ClockWidget.kt` draw the same thing, and so do `DayFaces.tsx` and `DayFaces.kt`; change both together. The app only shows small samples.
- How fast the days pop up is set in `assets/pops.json`, and the 24 sounds that go with them are made by `scripts/make-sounds.js`. After editing either, run `node scripts/make-sounds.js` (needs `ffmpeg`). New sounds need names in `src/i18n`.
- Migrations are only ever added, never edited.
- The browser database allows one open connection, so a second tab waits its turn (`databaseLock.web.ts`).
- Hosting the web app needs no special headers, but unknown paths must serve `index.html`.

## License

The code is free to use, copy and change under the [MIT license](LICENSE). The fonts belong to their makers and are under the [SIL Open Font License](docs/font-licenses.txt).
The koala logo and the name Koalander are not part of either: please give a version of your own another name and icon.

Progress is in [DEVELOPMENT_PLAN.md](DEVELOPMENT_PLAN.md); changes are in [CHANGELOG.md](CHANGELOG.md).
