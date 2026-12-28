# Changelog

All notable changes to this project are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.3.65] — 2026-12-28

### Added

- Show the name of a multi-day event on every day in the Months view. The event editor's More section now has one "Show name" choice for events longer than a day: First day (as before), Every day or Vertically. It replaces the "Show name vertically" checkbox; existing events keep their setting. When the event shares a day with another one, both names show in full and the month column widens if needed. Stored per event (`events.label_every_day`, migration 0030), refused together with `label_vertical`, and included in export/import.

## [1.3.64] — 2026-12-25

### Security

- react-router 7.18.8 (GHSA-qhgm-jj2j-75wj) and the other pending front-end package updates from `npm audit fix`, including zod and the Vite build tooling. The dependency audit is clean again.

## [1.3.63] — 2026-12-24

### Security

- Web image: Caddy rebuilt with Go 1.26.12 and chi 5.3.0 (GHSA-rjr7-jggh-pgcp), grpc-gateway 2.29.0 (CVE-2026-37236), klauspost/compress 1.20.2 (CVE-2026-116591), x/net 0.64.0 and x/crypto 0.60.0 (CVE-2026-97044, CVE-2026-97048, CVE-2026-97049, CVE-2026-97053). 1.3.62 failed the image scan on these and published only its API image; this release carries its changes, so skip 1.3.62.

## [1.3.62] — 2026-12-24

### Added

- Undo for a deleted to-do: it disappears at once and a "To-do deleted" message offers Undo for 8 seconds. Undo adds it again with the same title, day and due date; one that was already done comes back ticked, listed under today.
- Overdue section in the to-do column, in red, above Due today. "Due today" now holds only what is due today. The order is Overdue, Due today, No due date, Due later.
- Arrow keys walk through the days in the Months view without stopping at the month: Up and Down carry into the next month and year, Left and Right into the neighbouring year. An arrow key pressed anywhere on the calendar page lands on the highlighted day. In a day's window, Alt+Left and Alt+Right (or the new arrow buttons beside the date) show the previous or next day.

### Changed

- Smaller first download (about 158 kB compressed, down from 177 kB): Settings, the sign-in pages and the event editor are fetched when needed, the editor in the background right after the calendar opens. A tab left open across an upgrade reloads itself once if a page file is gone.
- The event editor opens straight away from the copy the calendar already holds.
- Event edits, new to-dos and deleted to-dos show before the server answers, and are put back if it refuses.
- The previous and next year are loaded ahead, so changing year is immediate.

### Fixed

- Undoing an event delete now refreshes the vacation balance as well as the calendar.

## [1.3.61] — 2026-11-26

### Fixed

- The calendar's Import button shows its label only on very wide screens (1536 px and up) and is an icon elsewhere, so the toolbar and category pills stay on one line at 1440 px instead of wrapping and shortening the calendar.

## [1.3.60] — 2026-11-26

### Added

- Import button on the calendar, after Today (icon only on phones): it opens the calendar-file import in a window over the calendar. Choose or drop an .ics file, pick the category, see what would be added, then import; the calendar refreshes straight away. The import under Settings › Your data stays and works the same way.

## [1.3.59] — 2026-11-16

### Security

- dnspython 2.9.2 (CVE-2026-128089) and opentelemetry-api 1.45.2 (CVE-2026-126360) in the API image. 1.3.58 failed the image scan on these and published only its web image; this release carries its changes, so skip 1.3.58.

## [1.3.58] — 2026-11-16

### Changed

- The to-do column's done to-dos are now a collapsible Done section at the bottom of the column (closed by default, remembered per device) instead of a Done button and pop-up. It lists them by the day they were done, most recent first; unticking one puts it back among the open to-dos.

## [1.3.57] — 2026-11-13

### Security

- golang.org/x/net v0.62.0 (CVE-2026-78661) and golang.org/x/crypto v0.58.0 in the web image's Caddy build. 1.3.56 failed the image scan on this and published only its API image; this release carries its changes, so skip 1.3.56.

## [1.3.56] — 2026-11-13

### Added

- To-do column beside the calendar on wide screens (Settings → Appearance → To-do column: Off, Left or Right; saved on the account as `users.todo_column`, migration 0029). It lists every open to-do in three sections, No due date, Due today (overdue ones included, oldest first) and Due later, with a field to add one and edit, delete and check-off on each row.
- Done to-dos: the column's Done button lists the checked-off to-dos grouped by the day they were done, most recent first; unticking one puts it back on the list. New endpoint `GET /api/v1/todos/done` (newest first, `limit` up to 1000), and to-dos now include `done_at`.

## [1.3.55] — 2026-11-03

### Added

- Weekend shading (Settings → Appearance): Subtle (the theme's own look), Medium, Strong or Bold, making weekends and days off stand out in the Months view and the phone month view; Strong and Bold also set the weekend's weekday letters in bold. Saved on the account (`users.weekend_shade`, migration 0028).

### Fixed

- Multi-day events are rounded only at their first and last day, so they read as one bar instead of showing notches between days.

## [1.3.54] — 2026-11-02

### Changed

- Moving between years in the Months view keeps the months continuous: the previous year opens at December and the next year at January, instead of staying at the same scroll position.

## [1.3.53] — 2026-10-29

### Fixed

- Vertical events (their names and joined boxes) now take the past-day mark chosen in Settings (fade, stripes, crosshatch, line or cross), also while hovering a day; they were drawn above it and only got the strike-through. This replaces the 1.3.51 attempt, which did not take effect.

## [1.3.52] — 2026-10-29

Do not use: the v1.3.52 tag was pushed on the 1.3.51 commit by mistake, so its images are 1.3.51 without the fix. Skip to 1.3.53.

## [1.3.51] — 2026-10-29

### Fixed

- Joined vertical events now show the past-day mark (fade, stripes, crosshatch, line or cross) over their past days; the joined box's fill had covered it, leaving only the struck-through name.

## [1.3.50] — 2026-10-28

### Added

- Join vertical events into one box (Settings → Appearance): a vertical event spanning several days is drawn as one continuous block in the Months view, without gaps or day dividers between its days, rounded only at its outer corners (and outlined as a whole when outlines are on). Saved on the account (`users.join_vertical_events`, migration 0027).

## [1.3.49] — 2026-10-28

### Added

- Outline events (Settings → Appearance): a thin line around every event in the Months, Year and phone views, in a picked colour or each category's own colour. Saved on the account (`users.event_outline`, `event_outline_colour`, migration 0026).

### Changed

- The Months view follows the Corners setting: each month's block of days is rounded (outline, first and last day, week numbers) and event pills take the same radius as buttons.

## [1.3.48] — 2026-10-28

### Security

- dnspython 2.9.0 in the API image (CVE-2026-114605) and go-jose v4.1.6 in the web image's Caddy build (CVE-2026-116587). 1.3.47 failed the image scan on these and published no images; this release carries its changes.

## [1.3.47] — 2026-10-28

### Added

- Corners (Settings → Appearance): square, small, medium (the previous look), large or extra large. Every rounded corner scales with it: buttons, fields, cards, dialogs, pop-ups, the calendar frame, Year view days, phone event cards and, new, the event pills of the month grid. Pills and dots stay round. Saved on the account (`users.corner_radius`, migration 0025) and kept on the device for the first paint.

## [1.3.46] — 2026-10-26

### Added

- "One colour for all events" (Settings → Appearance): every event in the calendar views, agenda, search, day lists and category pills is drawn in one chosen colour (palette or custom) instead of its category's. The category colours are kept and come back when it is switched off; holidays keep their own colours. Saved on the account (`users.single_colour`, `single_colour_value`, migration 0024).

## [1.3.45] — 2026-10-26

### Added

- To-dos can be edited: the ✎ button next to a to-do opens its title and due date in place (Save or Enter keeps the changes, Cancel or Escape drops them, and an empty date clears the due date). Only what changed is sent.

## [1.3.44] — 2026-10-26

### Added

- "Strike through past days" has a style (diagonal stripes, cross-hatch, single diagonal line, cross, or fade) and a strength (light, medium, strong), and now also marks past days in the Year view and on phones.
- The switch, style and strength are saved on the account (`users.strike_past`, `past_style`, `past_strength`, migration 0023). Until the switch is first flipped, each device keeps its own earlier choice.

## [1.3.43] — 2026-10-26

### Security

- The images always rebuild their final stage, so its OS upgrade picks up the latest security fixes instead of reusing a cached layer (brotli CVE-2026-111497, curl CVE-2026-92392). 1.3.42 published no images because of this.

## [1.3.42] — 2026-10-26

### Added

- A much bigger category icon picker in Settings › Categories: about 200 emoji in groups (travel, work, family, health, sport, food, nature, symbols…), a search box, and a field to paste any other emoji (flags and combined emoji included).

## [1.3.41] — 2026-10-23

### Added

- The colour of the to-do marker (ring, bar, badge or triangle) can be picked in Settings, and is saved on the account (`users.todo_marker_colour`, migration 0022). "Use the theme colour" goes back to the theme's amber; the badge count switches between white and black text to stay readable.

## [1.3.40] — 2026-10-23

### Security

- opentelemetry-api 1.45.0 → 1.45.1 (CVE-2026-114603).

## [1.3.39] — 2026-10-23

### Added

- A "To-do marker" setting (Settings › Appearance): a ring around the day number (the
  default), a coloured bar on the left, a badge with the count, or a corner triangle. It is
  saved on the account (`users.todo_marker`, migration 0021), so it follows the user.

### Changed

- To-do markers in the Months and Year views are amber and larger, so they stand out from the
  today highlight and event colours in every theme.

## [1.3.38] — 2026-10-22

### Fixed

- The day pop-up (and other pop-ups) moves up as its content grows, e.g. when adding to-dos on a
  day near the bottom of the screen, so it is never cut off. It moves back down when items are
  removed, and scrolls inside when taller than the screen.

## [1.3.37] — 2026-10-22

### Added

- To-do markers on the calendar: a day is marked when open to-dos are due on it, and today is
  marked when there are open to-dos without a due date. Desktop months and year views show a
  small corner triangle; the phone week strip and month show a small square by the event dots.
  Screen readers hear the count ("2 to-dos").
- `GET /api/v1/todos/open`: every open to-do, whatever its day.

## [1.3.36] — 2026-10-22

### Added

- A Dim theme: a lighter dark mode in slate greys with blue accents (Settings › Appearance ›
  Theme). Its text reaches WCAG AA (4.5:1); categories use the dark palette.
- The theme is stored on the account (`users.theme`, migration 0020), so it follows the user to
  every device. Until one is saved, the first device that loads takes the account its own choice
  (unless it follows the system). Each device still keeps a local copy for the first paint.

### Upgrade notes

- Database migration 0020 adds the nullable `users.theme` column. Take a `pg_dump` first.

## [1.3.35] — 2026-10-22

### Added

- Settings › Appearance › Category pills: a Column width slider (7 to 20 rem, per device) when the
  pills are on the left or right. The default is now 10 rem (it was 12), and long category names are
  cut off with an ellipsis in the column instead of widening it.

## [1.3.34] — 2026-10-22

### Added

- Settings › Appearance › Category pills: put the category filter pills above the calendar
  (as before), below it, or in a vertical column on its left or right. Per device, stored in the
  browser; the phone layout always has them on top.

## [1.3.33] — 2026-10-22

### Changed

- Birthdays in the daily summary email have a cake icon (🎂) in front of them, in both the HTML
  and the plain-text version.

## [1.3.32] — 2026-10-21

### Changed

- The daily summary email lists each event with its category pill before the event name, in
  aligned columns (time, category, event), in both the HTML and the plain-text version.

## [1.3.31] — 2026-10-21

### Fixed

- Text on a custom category colour is white unless black reads much better, so red now gets white
  text. The text contrast on the darkest of those colours is about 3.9:1 (was 4.5:1 with black).

## [1.3.30] — 2026-10-21

### Security

- 1.3.29 was not published: the release image scan failed on newly disclosed vulnerabilities.
  1.3.30 has the 1.3.29 changes and the fixes: `certifi` 2026.10.19 (API image), and Go 1.26.10 and
  `klauspost/compress` 1.18.7 in the Caddy build (web image). Skip 1.3.29.

## [1.3.29] — 2026-10-21

### Fixed

- A custom category colour is now shown as picked: the colour itself is the fill in the picker,
  Settings and the calendar, in the light and dark themes, with black or white text for contrast.
  It was being lightened (light) or darkened (dark), so it never matched the picker. The
  light-contrast theme still lightens it, to keep its 7:1 text contrast.
- The custom colour is sent straight from the picker's input, 350 ms after the last pick, instead
  of by an effect that watched its state.

## [1.3.28] — 2026-10-19

### Fixed

- The frontend of 1.3.27 did not compile in the Docker build (two type errors in the new colour
  code), so its web image was never published. 1.3.28 has the same features, with the types fixed.
  Skip 1.3.27.

## [1.3.27] — 2026-10-19

### Added

- **Any colour for a category.** Next to the 20 named colours, the category colour picker now has a
  custom swatch that opens the browser's colour picker (as TriggerLog does), so a category can be
  any colour. Hoje derives a pale fill and a text colour from it for each theme, keeping the text
  readable (WCAG AA in light and dark, AAA in the high-contrast theme), so it looks right in the
  month grid, year view, mobile views and the daily summary email. Existing categories keep their
  colours. Holiday calendars still use the named colours. Migration 0019 widens a check constraint;
  take a `pg_dump` first as for any migration. An export file with a custom colour cannot be read
  by an older Hoje.

## [1.3.26] — 2026-10-15

### Fixed

- Migration 0018 gives `event_invites.email` and `status` the text type the model declares
  (migration 0017 had created them as varchar, which made the CI schema check fail). No behaviour
  changes. If you have not deployed 1.3.25, you go straight to 0018.

## [1.3.25] — 2026-10-15

### Added

- **Invite people to an event by email.** The event editor has a new "Invite by email" section:
  enter an address (and an optional message) and Hoje emails the event's title, date, time, repeat
  and notes with a calendar (.ics) invitation attached, so the recipient can add it to their own
  calendar and reply to you (Reply-To is your address). Each event keeps a record of everyone it
  was sent to, with the time and whether the mail server delivered it; a failed delivery is
  recorded too. Limited to 20 invitations an hour per user. New endpoints:
  `GET` and `POST /api/v1/events/{id}/invites`. Needs email configured on the server. Migration
  0017 adds the `event_invites` table and lets `notification_log.kind` be `invite`; take a
  `pg_dump` first as for any migration. Export and import files do not carry the invitation
  record.

## [1.3.24] — 2026-10-15

### Added

- **Weekly and every-two-weeks repeats.** An event can now repeat weekly (every 7 days) or every
  two weeks (every 14 days) from its start date, with an optional end date, next to the existing
  monthly and yearly options. Reminders, the daily summary, vacation counting and the calendar
  all follow them. Export and import files accept `"repeat": "weekly"` and `"biweekly"` (a file
  with them cannot be read by an older Hoje). The .ics import now keeps a plain weekly or
  every-two-weeks rule as a repeating event instead of writing it out as separate events.
  Migration 0016 only widens a check constraint; take a `pg_dump` first as for any migration.

## [1.3.23] — 2026-10-15

### Changed

- **Higher import limits.** Previews (dry runs) no longer use up the import allowance: real imports
  are limited to 30 an hour and previews to 120 an hour, counted separately (it was 10 an hour for
  both, and every preview, including each category change in the .ics import, counted).

## [1.3.22] — 2026-10-15

### Added

- **Import .ics calendar files.** Settings › Your data › **Import a calendar file** adds the events
  of an iCalendar file (Google Calendar, Outlook, Apple Calendar and others) to a category you
  choose, after a preview. Events you already have are skipped, so a second import adds nothing.
  All-day, timed and multi-day events, locations, descriptions and reminders before the start are
  kept, and times are shown in your time zone. Plain yearly and monthly repeats stay repeating
  events; other repeats (weekly, daily, with exceptions or moved instances) are written out as
  separate events from five years back to two years ahead. New API route `POST /api/v1/import/ics`
  (10 MB, same 10-per-hour limit as the data import). Adds the `icalendar` and
  `recurring-ical-events` libraries to the API.
- Operators who run their own Caddy in front of the API: the 10 MB body allowance now also covers
  `/api/v1/import/ics` (the bundled `deploy/Caddyfile` does it already; NPM's
  `client_max_body_size` still needs `10m` for files over 1 MB).

## [1.3.21] — 2026-10-13

### Changed

- **Birthdays are ordinary events and sync both ways with FelizAnniv.** Each FelizAnniv person is
  now a yearly all-day event ("Ana's birthday") in a "Birthdays" category that you can rename,
  move, annotate, give a reminder, or delete. Changes made in Hoje are sent to FelizAnniv (a new
  yearly all-day event in the Birthdays category becomes a new person; deleting an event deletes the
  person), changes made in FelizAnniv are copied into the event, and when both sides changed the
  same detail (name, date or notes) since the last sync, Hoje wins. Syncing happens every 6 hours,
  about 20 seconds after an edit, and on **Sync now**; a sync sends at most 40 changes (FelizAnniv's
  rate limit) and returns a minute later for the rest. The notes of a birthday are now shared with
  FelizAnniv (they used to be ignored). Migration 0015 converts the birthdays you already have; it
  needs no action, but take a `pg_dump` first as for any migration.
- Disconnecting FelizAnniv keeps the birthday events (as ordinary events) instead of deleting them.
- The daily summary still lists today's birthdays with their age, now from the events; birthday
  events no longer appear in its event lists or in "what changed".
- A replace import unlinks the birthday events it moves to the bin, so it never deletes people in
  FelizAnniv; birthday events are part of the export file as ordinary events.

### Removed

- The read-only birthday overlay: the per-device "Show birthdays" switch and the Birthdays overlay
  chip (the Birthdays category has a normal chip), the `GET /birthdays` endpoint and the
  `birthdays` table.

## [1.3.20] — 2026-10-12

### Fixed

- The web image is built with Go 1.26.9 and `golang.org/x/net` 0.60.0 / `x/crypto` 0.57.0 so it
  passes the vulnerability scan again. 1.3.19 (the reminder bell in the month grid) was published
  for the API only; 1.3.20 publishes both images.

## [1.3.19] — 2026-10-12

### Added

- Events that have a reminder show a bell (🔔) after their title in the month grid, on horizontal
  and vertical labels alike.

## [1.3.18] — 2026-10-09

### Added

- To-dos. Add them from the day popover (desktop) or the day view (mobile), with an optional due
  date. An open to-do moves to the next day until you check it off; a checked-off one stays on the
  day you completed it. On page load a pop-up lists the to-dos due today or overdue, and the daily
  summary email has a "To-dos due" section. To-dos sync live between tabs and are part of the
  per-user export and import (optional `todos` key; format version unchanged). Migration 0014.

## [1.3.17] — 2026-10-09

### Fixed

- "Add with details" in the day popover (and "More" in the mobile quick-add sheet) no longer
  throws away the title you had typed: the full editor opens with it in the Title field.

## [1.3.16] — 2026-10-09

### Added

- Choose where the category icons are drawn (Settings › Appearance): "Icons in the calendar and
  event lists" (switch it off to keep the icons only in the category pills) and "Icons on
  vertical event labels". Both are stored on your account (`icons_in_calendar`,
  `icons_on_vertical`, migration 0013) and need "Show category icons" to be on.

### Fixed

- Events within a day no longer sort differently because of their category icon.
- The e2e suite starts its users with category icons off, so the layout specs measure bare titles.

## [1.3.15] — 2026-10-09

### Added

- Category icons: each category can have a small glyph, shown in the filter pills, the month grid
  event titles, the agenda, search results, the day list and the mobile day cards. Pick one in
  Settings › Categories (24 glyphs, or none). The default categories get one (migration 0012
  also gives them to existing categories of the same name that have no icon).
- Settings › Appearance › "Show category icons" switches the glyphs on or off. It is stored on
  your account (`show_category_icons`, `PATCH /api/v1/me`) and follows you to every machine.

## [1.3.14] — 2026-10-09

### Changed

- Past days (the "Strike through past days" option) are now marked with diagonal stripes over the
  whole day, like the holiday hatching, instead of a thin strike-through. Fully past vertical
  labels keep their line-through.

### Added

- Past days stripe colour: Settings › Appearance has a colour picker (grey by default, with a
  Reset button). It is stored on your account (`past_stripe_colour`, migration 0011,
  `PATCH /api/v1/me`) and follows you to every machine.

## [1.3.13] — 2026-10-09

### Added

- Category counters: each category pill shows how many event occurrences it has in the visible
  range (the viewed year on desktop, the visible week or month on mobile; repeating events count
  once per occurrence). A pill that is switched off keeps its count and stays dimmed, and the
  pill's accessible name includes the count.
- Reorder the events of a day: the day popover has "Move up" / "Move down" buttons when it lists
  more than one event. The order is saved per event (`day_order`, migration 0010,
  `POST /api/v1/events/reorder`), follows you to every machine and applies to the month grid,
  agenda, mobile views, the popover and the daily summary email. A multi-day event has one
  position for all its days. Reordering is not an edit (it does not appear under "Changes since"
  in the daily summary) and `day_order` is included in export/import. Never-reordered events
  keep today's order; a newly created event appears first among its day's events until ordered.

## [1.3.12] — 2026-10-09

### Changed

- Daily summary email: the sections now come in the order Today, Birthdays & holidays, Tomorrow,
  Changes since, with a separator line between them. Section titles are bold and underlined in
  the HTML email; in plain text they are capitalised with an underline row.

## [1.3.11] — 2026-10-08

### Added

- Daily summary email (Settings › Email › Daily summary): at a time you choose (default 07:00 in
  your time zone) Hoje emails the changes made since the previous summary, today's events, today's
  birthdays and holidays and tomorrow's events. Days with nothing to report send nothing, and a
  summary is never sent twice. "Send a test summary" sends one immediately.
- API: `daily_summary_enabled` / `daily_summary_time` on `PATCH /api/v1/me` (and read-only
  `daily_summary_last_sent_at`), `POST /api/v1/settings/email/daily-summary/test`; both settings
  are included in export/import. Migration 0009.

### Fixed

- "Recent emails" no longer fails when the log contains security notices.

## [1.3.10] — 2026-10-08

### Added

- Hovering (or keyboard-focusing) a day highlights that row's weekday label in the left gutter and
  tints the same row across all months, so the day of week of the hovered event is easy to read.

### Changed

- The month grid opens horizontally centred on the current month (the Today button and search
  results centre their month too). It re-centres while column widths settle after load, and stops
  as soon as you scroll or interact.

## [1.3.9] — 2026-10-08

### Changed

- Vertical (rotated) event names that do not fit the event's height on one line now wrap at word
  boundaries into up to 3 lines at the chosen "Vertical event text size"; only if that is still
  too long the text shrinks (never below 9 px), and a name that cannot fit even then (for example a
  single very long word) is shown as a normal horizontal title. Words are never broken. The
  rotated column widens with the number of lines; names that fit on one line look as before.

## [1.3.8] — 2026-10-08

### Added

- A "Light (high contrast)" theme (Settings › Appearance): pure white surfaces, black text,
  darker borders and month outlines, a thicker focus ring, outlined events and holidays, and a
  category palette where every event text/fill pair reaches WCAG AAA (7:1). Light, Dark and System
  are unchanged.
- Eight more category colours (rose, fuchsia, purple, sky, emerald, yellow, brown, gray; 20 in
  total) in the colour picker, in all three themes. Migration 0008 widens the colour constraint;
  rolling it back turns categories using a new colour into slate.

## [1.3.7] — 2026-10-08

### Added

- Settings › "Vertical event text size" (10–32 px, default 12, stored per user like "Events shown
  per day", `vertical_text_size` on `PATCH /api/v1/me`, included in export/import; migration 0007).
  Rotated multi-day labels use that size and shrink only when the name does not fit the event's
  height; the narrow rotated column widens with the size. A name that cannot fit even at the
  minimum size is still drawn as a horizontal title.

## [1.3.6] — 2026-10-08

### Changed

- Month grid: events are always packed to the left of the day with no gaps, and the last one
  fills the cell to the right edge. Rotated multi-day labels use only their own narrow column
  (first, hard left) instead of spreading across the width of a horizontal event lane, and other
  events no longer leave an empty slot next to them. Month columns are sized from the widest
  single day.

## [1.3.5] — 2026-10-08

### Changed

- Rotated multi-day labels now sit first in the month column, hard left right after the day
  number, ahead of the holiday / birthday text and the horizontal events, instead of drifting
  towards the middle of a wide column.

### Fixed

- Version 1.3.4 accidentally contained six stray temporary files; they are removed.

## [1.3.4] — 2026-10-08

### Fixed

- Event, birthday and holiday names are never cut off or shortened: month columns are re-measured
  once web fonts have loaded and count the lane border, the ellipsis and clipping are gone, and a
  rotated multi-day label whose name does not fit the block height is shown as a normal
  horizontal title instead. The agenda, search results, day list, holiday list and vacation pill
  no longer truncate either.

## [1.3.3] — 2026-10-08

### Changed

- "Events shown per day" is now stored per user in the database (migration 0006,
  `max_events_per_day` on `PATCH /api/v1/me`, included in export/import) instead of per device, so
  it follows you to every machine. It starts at 2; set it again in Settings after upgrading.
- Month grid: events, birthdays and holidays are always horizontal and share one row with the day
  number; the month column grows wider to fit them instead of rows growing taller, so only
  horizontal scrolling is needed. Rotated multi-day labels work for any limit (1–6) and their
  width counts towards the column width.

## [1.3.2] — 2026-10-08

### Added

- Settings › Appearance › "Events shown per day" (1–6, default 2, per device). Events beyond the
  limit are still counted as "+N".

### Changed

- Birthdays and holidays stay visible on days that also have events, as a text line above the
  events instead of a small corner mark.
- A month column holding only rotated (vertical) event labels now shrinks to the width those
  labels need.

### Fixed

- A calendar tab left open for a long time no longer goes stale: it refetches when the tab becomes
  visible, regains focus or the browser comes back online (plus a 5-minute safety refetch while
  visible), and "today" rolls over at midnight without a reload.

## [1.3.1] — 2026-10-06

### Fixed

- Pointing the FelizAnniv sync at FelizAnniv's web page (which answers every path with its HTML
  page) now says so and asks for the backend address (usually port 4000), instead of "FelizAnniv
  sent a response Hoje does not understand". The Settings hint and README now ask for the backend
  address rather than "the address you open FelizAnniv at".

## [1.3.0] — 2026-10-05

### Added

- Birthdays from FelizAnniv: Settings › FelizAnniv birthdays connects your FelizAnniv server with
  its address and an API key (FelizAnniv Settings › API Keys). Hoje tests the connection before
  saving, stores the key encrypted (only a short hint is ever shown) and syncs one way, FelizAnniv
  to Hoje, every 6 hours or on "Sync now". Birthdays appear read-only on the calendar like
  holidays ("🎂 Ana (34)"; 29 February on the 28th in other years) in the month grid, year view,
  agenda, day popover and the mobile views, with a per-device "Show birthdays" switch and a
  Birthdays chip. They are not events: no reminders, no leave or working-day effect, not exported.
- API: `GET/PUT/DELETE /api/v1/integrations/felizanniv`, `POST /api/v1/integrations/felizanniv/sync`
  and `GET /api/v1/birthdays?from&to`; realtime entity `birthday`. Migration 0005 adds
  `felizanniv_integrations` and `birthdays`.
- `HOJE_INTEGRATION_ALLOWED_PRIVATE_CIDRS`: private networks the sync may reach (empty by default:
  public addresses only). Every outbound request goes through a new SSRF guard: loopback,
  link-local and metadata addresses are always refused, Hoje's own container networks too (unless
  an exact address is listed), the resolved address is pinned against DNS rebinding, redirects are
  not followed and responses are limited to 10 s and 5 MiB per page.

### Changed

- The worker of `deploy/compose.test.yml` joins a new `egress` network so it can reach
  FelizAnniv; in `deploy/compose.prod.yml` it already had one.
- `httpx` is now a runtime dependency of the API image; its per-request log lines are silenced.

### Upgrade notes

- To sync from a FelizAnniv on your LAN, set `HOJE_INTEGRATION_ALLOWED_PRIVATE_CIDRS` in
  `deploy/.env` (for example `192.168.10.0/24`, or better the FelizAnniv host as `/32`) and
  recreate `api` and `worker`. Nothing to do otherwise.

## [1.2.0] — 2026-10-05

### Added

- Export and import of your data. Settings › Your data downloads categories, events with their
  reminders, leave allowances, holiday calendar settings and your changes to the bundled holidays,
  time zone and weekend days as one JSON file (`GET /api/v1/export`; format in
  `docs/export-format.md`). Passwords, two-factor secrets, recovery codes and sessions are never
  included.
- Import (`POST /api/v1/import`): the whole file is validated with the API's own bounds, previewed with a
  dry run, then applied in one transaction with a precise error path (for example
  `events[57].end_date`) when something is wrong. **Merge** reuses categories by name and skips
  duplicate events; **replace** asks for your password and moves the current events and categories
  to the bin first. Limited to 10 imports per hour, 20 000 events and 10 MB per file; one realtime
  change refreshes open browsers. Audit log events `data_exported` and `data_imported` (mode and
  counts only).

### Changed

- The request body limit is now per route: 10 MiB for `/api/v1/import` (Caddy and API), 1 MiB
  everywhere else as before. If you use Nginx Proxy Manager, set `client_max_body_size 10m` in its
  Advanced block to import files over 1 MB.
- Restoring a binned event whose category was binned too (after a replace import) brings the
  category back when no live category has taken its name.

## [1.1.0] — 2026-10-05

### Added

- Database backups run inside the app. The worker dumps the database every night
  (`BACKUP_SCHEDULE_HOUR`, in `TZ`) with `pg_dump -Fc`, verifies and fsyncs each dump, keeps
  `BACKUP_KEEP_DAYS` days and records every run in the new `backup_runs` table (migration 0004).
  A missed schedule is made up for when the worker starts; two workers never back up at once.
  New settings: `HOJE_BACKUP_ENABLED`, `HOJE_BACKUP_DIR`, `BACKUP_SCHEDULE_HOUR`,
  `BACKUP_KEEP_DAYS`, `TZ`.
- Settings › Backups (instance owner only): last backup, schedule, recent runs with errors,
  a "Back up now" button and a warning when the last backup is older than 26 hours. Backed by
  `GET /api/v1/backups` and `POST /api/v1/backups`; updates live through the realtime stream.
  There is deliberately no download or restore endpoint: restores stay a command-line operation.

### Changed

- The separate `backup` container and `deploy/backup/backup.sh` are removed. The `hoje-api`
  image now ships the PostgreSQL 17 client (`pg_dump`, `pg_restore` from the official PGDG
  repository), and the worker mounts the backups volume at `/backups` (the API does not).
- `HOJE_BACKUP_DIR` now names the directory inside the container; a host path for the backups is
  `HOJE_BACKUP_DIR_HOST` in `deploy/.env`.
- A failed backup no longer shows up as an unhealthy container; it is visible in Settings ›
  Backups and in the worker log (`backup_failed`).
- Restore guide, hardening checklist and threat model updated: the worker can now read and delete
  the local dumps, so encrypted off-host copies matter more.

### Upgrade notes

- Delete the old `backup` service from your compose file (or use the new
  `deploy/compose.prod.yml`) and rename `HOJE_BACKUP_DIR` to `HOJE_BACKUP_DIR_HOST` if you set it.
- Existing dumps stay in the `hoje_backups` volume (or your host directory). Give them to the
  app user once so the worker can write and prune there:
  `docker run --rm -v hoje_backups:/b alpine chown -R 10001:10001 /b` (host directory:
  `sudo chown -R 10001:10001 <dir>`). See `deploy/backup/restore.md`.
- The worker takes a first backup when it starts, because it has no record of an earlier one.

## [1.0.1] — 2026-10-05

### Fixed

- The app now reports its real version (the API, its OpenAPI document and `hoje.__version__`
  still said 0.1.0 in the 1.0.0 images; image tags and labels were already correct).

## [1.0.0] — 2026-10-05

### Added

- Optional `HOJE_SETUP_TOKEN`: while no account exists, the first registration requires it.
- Security notification emails after a password change or reset, turning 2FA off, and
  regenerating recovery codes.
- Structured security logs (`auth_failed`, `auth_locked`, `auth_event`) for CrowdSec or fail2ban.
- Threat model (`docs/threat-model.md`) and internet-exposure hardening checklist
  (`docs/hardening-checklist.md`).
- Dependabot for GitHub Actions, Docker images, Python and npm dependencies.
- Mobile test coverage for holiday cards and dots, the vacation balance sheet and week numbers.

### Changed

- Vertical event names read bottom-to-top and shrink to fit the height of their block.
- Each month column's minimum width follows its widest title (three day-number widths when it has
  no text); the "Fit columns to text" setting was removed.
- Base images are pinned by digest and receive OS security updates at build time.
- Releases push exactly the image that was scanned, with build provenance and an SBOM.
- `TRUSTED_PROXIES` is required by the production compose file.
- Email delivery log entries older than 180 days are deleted by the daily housekeeping.

### Fixed

- A live-sync connection that failed before sending anything could keep counting toward the
  10-stream limit.
- Dates near the representable limits could cause server errors; dates are now limited to
  1900–2200 and single events to 366 days.

### Security

- Request bodies are capped at 1 MB in Caddy and in the API, so oversized uploads can no longer
  exhaust the API's memory.
- Browsers that signed in before carry a signed device cookie, so strangers failing logins against
  the account cannot lock the owner out; account-wide lockouts are capped at 15 minutes.
- IPv6 clients are throttled per /64 network.
- API responses are sent with `Cache-Control: no-store`; the OpenAPI schema is not served in
  production; SQL parameters are kept out of logs; Caddy's access log no longer records cookies,
  CSRF tokens or query strings.
- Production requires an `https://` `HOJE_PUBLIC_URL`.
- A test guarantees every state-changing API route keeps its CSRF and login protection.

## [0.7.0] — 2026-10-03

### Added

- Production deployment behind Nginx Proxy Manager with TLS termination.
- Nightly backup service with retention policy and restore instructions.
- Smoke test suite covering registration, 2FA, event creation, live sync, email delivery, and security header validation.
- Release pipeline publishing images to Docker Hub with SHA and version tags.
- GitHub Actions CI/CD workflows for testing, building, and releasing.

### Changed

- Production compose stack (`compose.prod.yml`) with PostgreSQL, API, worker, web, and backup services.

### Fixed

- Login throttle now keys on trusted `X-Real-IP` (passed by Caddy from `TRUSTED_PROXIES`) instead of spoofable `X-Forwarded-For`.
- Vertical event names shrink to fit their column width.
- Month column minimum width follows its widest text.

## [0.6.0] — 2026-10-03

### Added

- Email reminder delivery: due-time calculation, scheduling, claiming with `FOR UPDATE SKIP LOCKED`, and retry logic (1, 5, 30, 120 min).
- Reminder bell icon and SMTP configuration hint in the frontend.
- Daily worker housekeeping and fast E2E test interval.

### Fixed

- Reminder logs redact sensitive fields but record action counts.
- Vertical event names display bottom-to-top.

## [0.5.0] — 2026-10-02

### Added

- Vacation balance pill showing used, planned, and remaining days for the calendar year.
- Vacation balance settings and leave policy management (allowance and carried-over days).
- Holiday calendar support for Portugal (PT) and United Arab Emirates (AE) with working-day counting.
- Working-day arithmetic: excludes weekends (configurable per user) and enabled non-working holidays.
- Leave impact preview on event creation/editing.
- Fit columns to text: column widths automatically adjust to their content.
- Event leave_impact field indicates which leave events affect vacation balance.
- Text size setting (small, normal, large).
- Week number display in the calendar.
- Per-event vertical label flag for multi-day event visibility.

### Changed

- Calendar outline styling: outlined months with centered month names.
- Past days can be struck through (user-configurable).

## [0.4.0] — 2026-10-02

### Added

- Live sync across devices over Server-Sent Events (SSE) with Postgres `LISTEN/NOTIFY`.
- Real-time change warnings in the event editor when another device modifies the event.
- Live sync status pill in the calendar header.
- Vertical event names for multi-day events (improves visibility on crowded days).

## [0.3.0] — 2026-10-02

### Added

- Mobile day and month calendar views optimized for phones.
- Mobile quick add with click-type-Enter flow.
- View persistence (remembered settings per device).
- Playwright end-to-end test suite covering auth, event creation, same-day layout, and mobile views.
- Isolated throwaway compose stack for E2E testing.

### Fixed

- Event editor day popover focus after visibility change.
- Auth flow in open-registration mode.

## [0.2.0] — 2026-10-02

### Added

- Desktop month grid: 12 months side by side, weekday-aligned rows, weekends shaded, today highlighted.
- Year and Agenda views for alternate calendar layouts.
- Search events by title (case-insensitive, trigram-indexed).
- Event and category API with category management and colour palette (12 fixed keys).
- Month layout pure function with lane assignment for visual rendering.
- Toast, popover, and sheet-capable dialog primitives for the UI.
- Date helper utilities and Recurrence expansion (monthly, yearly) with `repeat_until` support.
- Category filter chips.

### Changed

- Regenerated API types from OpenAPI schema.

## [0.1.1] — 2026-09-30

### Added

- Authentication with email and password using Argon2id hashing.
- Two-factor authentication (TOTP) with recovery codes.
- User registration and login with CSRF protection.
- Session management with rotating tokens, 7-day idle timeout, and 30-day absolute lifetime.
- Password reset flow with time-limited tokens.
- Me endpoint for user profile and settings.
- Security primitives: AES-GCM encryption for TOTP secrets, zxcvbn password strength check, secure session cookies (`__Host-`, HttpOnly, Secure, SameSite=Lax).
- Progressive login lockouts per client address, per account, and per trusted device.
- Email notifications for password changes, 2FA updates, and recovery code regeneration.
- Comprehensive auth test coverage (registration, login, 2FA, recovery codes, password reset, lockouts).

### Changed

- Frontend auth data layer and UI primitives for authentication screens.
- Settings sections for account, security, email, and sessions.
- Route guards and user menu.

## [0.1.0] — 2026-09-30

### Added

- FastAPI backend with SQLAlchemy async, PostgreSQL 17, and Alembic migrations.
- React 19 frontend with Vite, Tailwind CSS, TanStack Query, and openapi-fetch.
- Caddy web server serving the SPA and proxying `/api`.
- Docker Compose for development (with hot reload) and testing stacks.
- CI workflow: backend lint/format/test, frontend lint/typecheck/test/build, Docker Trivy scans, dependency audits.
- Documentation of architecture, API contract, database schema, and working conventions in [docs/PLAN.md](docs/PLAN.md).
- Docker image security: non-root, read-only filesystem, capabilities dropped.
- Structured JSON logging with structlog.
