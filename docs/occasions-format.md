# Koalander occasions, version 1

One JSON format for both ways in: a file the person imports, and an address the app keeps in sync with.

```json
{
  "format": "koalander-occasions",
  "version": 1,
  "name": { "en": "Iran holidays", "fa": "تعطیلات ایران" },
  "calendar": "shamsi",
  "updateEveryHours": 24,
  "occasions": [
    { "name": { "en": "Nowruz", "fa": "نوروز" }, "date": "01-01", "holiday": true },
    { "name": "Total solar eclipse", "calendar": "gregorian", "date": "2027-08-02" }
  ]
}
```

The app explains the file to everyone under Settings → Occasions → How to make a file, where the example can be saved too. This page is the full description, also for people who build a service.

A complete example is in [occasions-example.json](occasions-example.json), and a JSON Schema in [occasions.schema.json](occasions.schema.json).

## Making a file

1. Save [occasions-example.json](occasions-example.json), or the one the app offers.
2. Open it in a plain text editor, such as Notepad. Word processors change the quotation marks and spoil the file.
3. Replace the occasions with your own. Keep a comma between them, but none after the last.
4. In the app, open Settings → Occasions → Import file.

If the app says it is not an occasions list, a comma, quotation mark or bracket is usually missing, or `format`, `version` or the list's `name` is. If it names an occasion by its number, that one has a wrong name or date. Nothing is added until the whole file is right. Importing a changed file adds a second list, so remove the old one first.

## The list

| Field | Needed | Meaning |
|---|---|---|
| `format` | yes | Always `koalander-occasions` |
| `version` | yes | Always `1` |
| `name` | yes | What the list is called |
| `calendar` | no | Calendar of the dates below: `gregorian` (default) or `shamsi` |
| `updateEveryHours` | no | How often the app asks a service again, 1 to 720. Default 24. Ignored for files |
| `occasions` | yes | Up to 5,000 occasions |

## An occasion

| Field | Needed | Meaning |
|---|---|---|
| `name` | yes | Up to 200 characters |
| `date` | yes | `MM-DD` returns every year. `YYYY-MM-DD` happens once |
| `calendar` | no | Overrides the calendar of the list |
| `holiday` | no | `true` marks a day off. Default `false` |

- **Names** are one text, or one per language code: `{ "en": "…", "fa": "…" }`. The app shows its own language, else English, else the first one.
- **Digits** in dates are always 0 to 9, with leading zeros.
- **Leap days** (`02-29`, or `12-30` in Shamsi) move to the last day of the month in shorter years.
- **Dates that change every year**, such as lunar holidays, are listed once per year with `YYYY-MM-DD`.
- **Several days** are several occasions.
- Unknown fields are ignored, so you can add your own. If any occasion is not valid, the whole list is refused and the app names the first wrong one.

## Offering a service

Any address that returns this JSON works; a file on a web host is enough.

- Use `https://`. For development, `http://localhost` is allowed too.
- Send `Access-Control-Allow-Origin: *`. Without it, the web and Windows apps cannot read the answer.
- Answer with status 200 and at most 2 MB, within 15 seconds.
- Send an `ETag` or `Last-Modified` header to save traffic.
- Each answer replaces the previous list as a whole. To remove an occasion, leave it out.

The app sends a plain `GET` with no account, cookies or calendar data. It asks while it is open, never in the background. If a request fails, the last list stays and the app tries again after an hour.

Sign-in is not supported. A private address, such as one with a long random part, can serve a personal list, but anyone who has it can read the list.
