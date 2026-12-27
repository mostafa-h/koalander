# Development plan

One stage at a time. A stage starts only after the owner approves it.

| Stage | Scope | Status |
|---|---|---|
| 1 | Calendar essentials | In progress: confirming the Android first launch |
| 2 | Week and day timelines, recurring events, reminders, drag to reschedule, conflicts, collections, time zones | Not started |
| 3 | Tasks, with separate due and scheduled dates | Not started |
| 4 | Habits | Not started |
| 5 | Notes and journal | Not started |
| 6a | Accounts and sync | Not started |
| 6b | Google Calendar, more widgets, reports, natural language, suggestions, sharing | Not started |

Platforms, in priority order: Android, Windows, iOS, web.

## Decisions

- **One Expo codebase, with Tauri for Windows.** React Native Windows trails Expo's React Native version, and Expo's SQLite and notification packages do not support it.
- **No Next.js.** A private offline calendar gains nothing from server rendering.
- **StyleSheet with typed tokens**, not NativeWind, whose next major version is still a release candidate.
- **Look: big date, dots for days**, from the owner's reference image. Black days are past, orange is chosen, taupe is ahead, outlined is outside the month. This replaced the original green and serif direction. Day numbers stay inside the dots so dates can be tapped. A test enforces text contrast; the orange numeral is exempt, and the chosen day is also marked in the grid.
- **Two languages, switched live.** All words are in `src/i18n`; the compiler rejects a missing translation. Direction is set by a view style, not the phone's global setting, so no restart is needed. Persian uses the Vazirmatn font. A native speaker should review the wording.
- **Shamsi is a display choice.** `calendarSystem.ts` handles months and names; storage stays Gregorian, so switching never changes data. Conversion uses `jalaali-js` and is tested against the platform's calendar for 1950 to 2090. Stage 2 recurrence must repeat by the calendar the event was planned in.
- **The chosen day is always in the month shown**, so the big number never disagrees with the grid.
- **Dates and times are chosen inline** with our own pickers, so all platforms behave the same.
- **Search uses plain text matching.** The web build of SQLite has no full-text search.
- **Tauri may not rewrite the style policy** (`dangerousDisableAssetCspModification`). Its nonces switch off inline styles, which left animated content invisible on Windows. Script protection is unchanged.
- **Occasions are not events.** They are a month and day in one calendar and return every year. A date missing in a shorter year moves to the end of its month. Ready-made sets live in code (`readyMade.ts`) and hold fixed dates only; lunar religious days need published dates and are left out.
- **Lists from files and services** follow `docs/occasions-format.md`. Each is kept whole in one row and replaced as a whole, so a failed update can never leave half a list. The app only asks while it is open.
- **Android widgets live in `modules/home-widgets`** as plain Android code, because the ready-made widget libraries have no live clock. The clock is a picture, drawn again as each minute begins with an exact alarm that does not wake the phone. Android's own `TextClock` would need nothing to run, but a launcher shows texts without our fonts, so **test widgets as another app sees them** (a restricted context), never only in our own process. It is the fallback, in a plain font, where Android 12 was told not to allow exact alarms. Google Play allows `USE_EXACT_ALARM` only for alarm and calendar apps, so it has to be declared there. The app has no button to add a widget: home screens may silently ignore the request, as Smart Launcher did. A tap opens `koalander://clock?tab=…`, the page of that widget, which is only offered on Android. The app writes language, calendar and colors into the widgets' settings; they never read the database. They need Android 8. Phones often report a wrong widget size, so layouts must fit themselves to the real space and never trust the reported one. Android cannot blur the wallpaper behind a widget, so glass is a translucent layer and frost a thicker one with grain. A widget only receives taps and list scrolling, so the dial turns by tapping a date and other styles by tapping a side (kept for each widget, back to today after five minutes or at midnight). Android's only swipe element is a stack that always shows several cards, so there is no swiping.
- **No navigation bar.** The calendar is the only main screen; settings open on top of it like every other screen.
- **Two colors make a palette.** `src/theme/palettes.ts` works out every shade from a background and an accent, moving a color toward black or white only as far as it takes to be readable. An accent too faint for letters is only used to fill (`accentInk`). The first palette is the hand-made one.
- **Each Android icon is a launcher entry** (`activity-alias`) made by `modules/app-icon/app.plugin.js` from `assets/icons.json`, because Android has no other way. The change waits until the app is left, since Android may close an app whose entry goes away. Widgets open the activity itself, never an alias.
- **Clock styles are layers of text.** Our own fonts (`scripts/make-fonts.py`) turn a letter and the time into rows of digits, dots, a ring and hands, in the app and in the widget's picture.
- **Plans on the widget are a copy.** While chosen, the app hands the widget its events and occasions from a month ago to two months ahead, whenever they change. The other date styles are pictures drawn by `DayFaces.kt`; `DayFaces.tsx` draws the same in the app.
- **The calendar stands at a day without choosing it.** `calendarStore.ts` keeps both: moving to another month or to today only moves, a tap chooses and opens the day. `DayPanel.tsx` lets one day leave before the next enters, in one of three looks.
- **One shape for all days.** `dayShape.ts` turns the setting into a corner radius for the calendar, the hours of a day and the sound page. Home screen widgets keep their own look.
- **Events have two designs** (`AgendaRow.tsx`), used in the day list and in search. Big times is the default; hours as circles adds `HourStrip.tsx`, which shows 7 to 23 and stretches for earlier or later events.
- **The pop sound is our own small module** (`modules/pop-sound`), because the usual audio library asks for the microphone. On Android it is a system sound, so it follows silent mode. All sounds are made by `scripts/make-sounds.js`: one file each for Android, and a single one for the web, so that they all work offline once it is loaded. iOS has none yet.
- **Each event stores the time zone it was planned in**, because Stage 2 cannot recover it later.

## Stage 1 checklist

- [ ] Storage proven on every platform: done on web, Windows, an Android emulator and an iOS simulator
- [x] Project setup, strict types, lint, tests, CI
- [x] Theme: tokens, fonts, light and dark, contrast tests
- [x] Database: driver, migrations, repositories, tab lock
- [x] Date logic, tested in three time zones
- [x] Navigation: every button along the top edge, no navigation bar
- [x] Month and week views, swiping, dots, Today
- [x] Day agenda with empty and loading states
- [x] Create, edit, delete, undo, validation
- [x] Categories, search, settings, backup
- [x] Occasions in both calendars, with import and service sync
- [x] Big clock and day dial as Android widgets, with a page for their look (moved forward from Stage 6 on request)
- [ ] Try the widgets on an Android phone or emulator
- [x] Keyboard use, reduced motion, screen reader labels
- [ ] Android opens reliably the first time: sometimes stayed closed to the tests after a fresh install; fonts are now built in, to be confirmed with repeated runs
- [ ] Try it with TalkBack, VoiceOver and Narrator on real devices
- [ ] Final report

## Windows desktop widgets (step 1 in trial)

The clock and the date on the Windows desktop, looking like those on Android. Each is a small window without a frame, made by the Tauri app, that stays behind other windows and out of the taskbar. The Widgets Board of Windows 11 was passed over: it allows only Microsoft's plain cards, and needs another installer.

How it fits what is there:
- **Widgets never open the database**, which allows one open connection. The calendar hands its settings over through the browser storage both windows share (`desktopWidgets.web.ts`), so widgets can also draw without it. Plans take the same way.
- **Drawn by the code of the app.** `TimeFace.tsx`, `DayFaces.tsx` and `DayDial.tsx` draw the clock and all dates.
- **Settings stay in "Clock and date"**, which Windows shows too, with switches for what is on this computer's desktop.

Steps, each finished and approved before the next:
1. [ ] **Trial.** One clock window, to learn on real Windows whether it stays behind other windows, is see-through, and what "Show desktop" (Win+D) does to it. Windows hides ordinary windows then, so it may have to be brought back or tied to the desktop. If neither works well, stop here and decide again. Built: `desktop_widgets.rs`, `src/app/desktop-clock.tsx` and `src/app/desktop-date.tsx`. Measured on GitHub's Windows: a window that belongs to the desktop ("Program Manager") stays behind the calendar and stays in sight with "Show desktop"; "always on bottom" vanishes there. The first is kept, and can be dragged. Whenever another window comes forward the clock is put behind again. Still open: a look on a real PC, and whether pressing Win+D a second time brings the other windows back there: on GitHub's Windows the calendar stayed minimized until it was opened.
2. [ ] **Clock and date.** Done on request during the trial: the date window, with every style, language and plans. Places and sizes are remembered (`desktop-widgets.txt` in the app's folder, written by `desktop_widgets.rs`). Left: locking and clicks. With every style, font, color and calendar, solid, clear or glass. Drag to move, pull a corner to resize, lock in place. Positions are remembered, also when a screen is unplugged. A click opens that widget's page.
3. [ ] **Always there.** Done on request: an icon beside the Windows clock to open the calendar or quit, and a question on closing whether to run on there or end the app, with a setting to remember it (`closing.rs`, `CloseQuestion.tsx`). Left: adding an event and hiding the widgets from the icon. Starting with Windows is a switch, off until chosen.
4. [ ] **The rest.** Turning the dial and changing the day, frost if Windows can blur behind a small window, high-contrast and scaled screens, memory and battery use.

New parts: Tauri's own tray support and its official autostart plugin. No change to the database. Checks: the shared drawing in a browser, the windows themselves in the Windows job on GitHub (started by hand), and the look on a real PC.

## Known for later stages

- The app's own title bar on Windows does not open the snap layouts when the pointer rests on its maximize button. Win+Z and Win with the arrows still do.
- Tauri's notification plugin ignores schedules on desktop, so Stage 2 needs native Windows code or a tray process, such as the one planned for the desktop widgets.
- A closed web page cannot show local reminders; that needs a push server, so it waits for Stage 6a.
- Android calendar apps may use `USE_EXACT_ALARM` under Google Play's policy.
- Google Calendar access may need Google's review before release.
