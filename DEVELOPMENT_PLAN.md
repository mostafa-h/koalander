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
| 6b | Google Calendar, widgets, reports, natural language, suggestions, sharing | Not started |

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
- **Each event stores the time zone it was planned in**, because Stage 2 cannot recover it later.

## Stage 1 checklist

- [ ] Storage proven on every platform: done on web, Windows, an Android emulator and an iOS simulator
- [x] Project setup, strict types, lint, tests, CI
- [x] Theme: tokens, fonts, light and dark, contrast tests
- [x] Database: driver, migrations, repositories, tab lock
- [x] Date logic, tested in three time zones
- [x] Navigation: bottom bar and side bar
- [x] Month and week views, swiping, dots, Today
- [x] Day agenda with empty and loading states
- [x] Create, edit, delete, undo, validation
- [x] Categories, search, settings, backup
- [x] Occasions in both calendars
- [x] Keyboard use, reduced motion, screen reader labels
- [ ] Android opens reliably the first time: sometimes stayed closed to the tests after a fresh install; fonts are now built in, to be confirmed with repeated runs
- [ ] Try it with TalkBack, VoiceOver and Narrator on real devices
- [ ] Final report

## Known for later stages

- Tauri's notification plugin ignores schedules on desktop, so Stage 2 needs native Windows code or a tray process.
- A closed web page cannot show local reminders; that needs a push server, so it waits for Stage 6a.
- Android calendar apps may use `USE_EXACT_ALARM` under Google Play's policy.
- Google Calendar access may need Google's review before release.
