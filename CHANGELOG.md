# Changelog

## 1.4.2 · 16 Dec 2026

Changed
- The demo shows the kit's version, and has a new demo user

Upgrading from 1.4.1
- Nothing to do.

## 1.4.1 · 16 Dec 2026

Changed
- One new demo, Glasshouse, replaces the earlier ones. It shows every rule; `demo/rules.html` says where
- README explains how to use the kit in a project

Upgrading from 1.4.0
- Nothing to do: the kit's code is unchanged.

## 1.4.0 · 16 Dec 2026

Added
- Refreshing: show how old live data is, and keep the old data when a refresh fails [S4]

Fixed
- "5 minutes ago" now stays correct while a page is open [T3]

Upgrading from 1.3
- Nothing to do.

## 1.3.1 · 16 Dec 2026

Changed
- All explanatory text uses `.hint`, with a small gap under tables too; `.dim` is only for secondary facts [X5]

Upgrading from 1.3.0
- Change explanatory `<p class="dim">` to `<p class="hint">`.

## 1.3.0 · 16 Dec 2026

Added
- Show more and Previous / Next for long lists: `ui.pager()` / `<Pager>`, `.pager` [D6]
- When to hide, disable or leave an action enabled; disabled and read-only fields now look it [C8]
- Failed saves: `ui.busy()` inside a form leaves a "Not saved" notice above the buttons until the next try [X9]
- `ui.validate(form, rules)` / `useValidate` and `ui.seg(el, value, onPick)` replace code each page had copied [X4][C5]
- `tr[data-href]` rows open on click without page code; still put a real link inside [D1]
- `required` on an input adds the `*` to its label [X4]
- File input styling and rules [C9]; rules for entering dates, ranges and missing dates [T3]

Fixed
- Messages above a button ran off phones; they now wrap, and longer ones stay longer [X1]
- A second toast removed the first one's Undo; up to three now stack, and the countdown waits while in use [X3]
- Pressing Save straight after leaving a wrong field could miss: the error moved the button mid-click [X4]
- `fmt.ago()` said "just now" for future dates; `fmt.when(null)` said 1 Jan 1970 [T3]
- The "?" responds to taps just outside it [X5]
- `web/example.html`: rows can be picked with the keyboard [D1]
- "Unsaved changes" goes to the status line only, never above a button [X7]

Upgrading from 1.2
- Nothing breaks. Delete your own `check()`, `seg()` and `tr[data-href]` click code and use the kit's.
- Inputs already marked `required` gain a `*`.
- `busy()` failures inside a form now stay as a notice. Pass `{ failed: 'Not sent.' }` to change the first words.

## 1.2.0 · 16 Dec 2026

Added
- Title-bar search that finds and copies values across all records: `ui.search(find)` [L8]
- Two-column layout for wide pages: `.cols` with a `.main` child; phone order follows the HTML [L9]
- Read-only record views with editing behind a Configure page [L10]
- Secrets: masked, Show for 30 seconds, Copy, each use logged: `ui.secret()`, `.secret-val` [C7]
- Incident state: a record with a live problem leads with what's wrong, what still works, and next actions; shared faults are linked [X8]
- Timeline with notes: `.timeline` [D4]
- Live state instead of monitoring settings [D5]
- Key/value tables take a `td.act` column for Copy / Show; on phones they become label-above-value cards
- `.checklist`; inputs and selects inside `.row` grow to fill it; spacing for rows, paragraphs and fieldsets that follow forms and tables
- Timeline filter: Notes · Outages · Changes · All, defaulting to Notes [D4]
- Incident notices show the last time the same item failed, with a link to the notes from then [X8]
- `button.link` for inline actions inside text
- `package.json`, so the kit installs from its Git repo
- React: `<Search find onOpen>` (pass to `<Shell search={…}>`) and `<SecretCells value onUse>`

Changed
- Shared faults [X8] only when the data records a shared cause; incident text says only what the data knows

## 1.1.0 · 16 Dec 2026

Added
- Account button and menu in the title bar: who is signed in, Account settings, Switch account, Sign out [L7]
- Legal links and app version on the right of the status line; on phones both move into the Menu panel [L7]
- Busy buttons: `ui.busy(button, label, fn)` [C6]
- Page notices: `.notice` with ok / warn / err kinds [X6]
- Unsaved-changes warning: `ui.guard(form)` / `useUnsaved(dirty)` [X7]
- Page header row: `.page-head` [L4]
- Wide window: `.win.wide` (1280px) [L5]
- Solo pages for sign-in and errors: `body.solo`, `.card`, `.brand` [L6]
- Filter bar: `.toolbar`, `.count`; filter kept in the URL [D3]
- Shared formatting: `ui.fmt` / `fmt`, `<When>` [T3]
- Multi-level breadcrumbs: `ui.crumbs([{ href, label }, …])`; each level restores its filters; phones show only the parent [N2]
- `demo/`: a small multi-page app using all of the above
- `CHANGELOG.md` and a kit version in `tokens.json`, `ui.css`, `ui.js` (`ui.version`) and `ui-react.tsx`

Changed
- `ui.status(text, kind, button)`: optional third argument names the button. Pass it after any `await` [X1]
- Messages beside a button now appear above it, growing away from the nearest screen edge, so they are never cut off and never cover the next control [X1]
- `ui.init({ section })` replaces `parent` (still accepted)
- `ui.crumbs('Label')` (1.0 form) still works

Upgrading from 1.0
- Nothing breaks. To get the footer and account menu, pass `account`, `links` and `version` to `ui.init`.
- Pass the button to `ui.status` wherever it is called after an `await`.

## 1.0.0 · 16 Dec 2026

First version, from the NetKit "Classic · simple" style.
