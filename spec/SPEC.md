# UI/UX spec · ui-kit 1.4.2

The rules every app built with this kit follows, on every platform. Each rule has an ID that
`web/ui.css`, `web/ui.js` and the adapters cite in comments, so you can trace any line of code
back to the rule it implements, and any rule to its code (search for `[C2]`, for example).

**Style in one sentence:** a plain, dense, calm utility. Graphite and warm greys, visible borders,
native controls, colour only for meaning. Nothing on screen is there to look good; everything
carries information or shows what can be pressed.

**Audience:** people who are not technical, using the tool now and then. When a rule seems to cost
density or elegance, that is the trade-off being made on purpose.

Each rule: **the rule**, *why*, then how it lands on **Web** and **Native** (React Native / Expo).

---

## F · Foundation

**F1 · Utility over looks.** No gradients, illustrations, glass, blur, decorative icons or colour.
The only shadows are the two in `ui.css` (window, overlays).
*Why:* decoration competes with the content and dates fast.
Web: don't add CSS beyond `ui.css`; if a screen needs something new, add a rule to `ui.css` built from tokens.
Native: `StyleSheet` values come from `native/tokens.ts` only.

**F2 · Tokens only.** No raw hex colours, font sizes or radii in app code. Use the tokens in
`spec/tokens.json` (CSS variables on the web, `native/tokens.ts` on native). Layout numbers
(widths, a one-off gap) are fine.
*Why:* one place to change the look; light and dark stay correct.

**F3 · Light and dark from the same tokens.** Default follows the system. Offer a three-way
setting: Auto, Light, Dark.
Web: `ui.setTheme()` / `setTheme()` sets `data-theme` on `<html>`. Native: `useColorScheme()` plus a stored override.

**F4 · Colour is for meaning, and never on its own.** Only `err`, `ok` and `warn` are colours;
everything else is graphite. Every coloured signal also has a word or a symbol (pill dot + word,
⚠ + bold on errors).
*Why:* colour-blind users, glare, greyscale printing.

## T · Type

**T1 · 16px system font, line height 1.45.** Page heading 20px. 14px only for the status line and
button messages. Hints at 0.9em. No other sizes.
Native: `size.fontSize` 16, `lineHeight` 16 × 1.45 ≈ 23. Respect the OS font scale (don't set `allowFontScaling={false}`).

**T2 · Values in monospace.** IPs, IDs, codes, serials and figures people compare go in the mono
font at the same size as body text. Digits are tabular everywhere.
Web: class `mono`, or the value column of a `.kv` table. Native: `fontFamily: font.mono`, `fontVariant: ['tabular-nums']`.

**T3 · Dates and numbers look the same everywhere (UK).** Date: `16 Dec 2026`. Time: 24-hour
`17:24`. Recent times are relative ("5 minutes ago", "yesterday") with the exact date and time on
hover; anything older than a week shows the date. Numbers have thousands separators (`1,234,567`),
money `£1,249.50`, percentages to the precision that matters (`99.82%`).
Dates coming up read the same way ("tomorrow", "in 3 days"). No date is a dash, never 1 Jan 1970.
Ranges share what they can: `14–16 Dec 2026`. Never all-number dates such as 03/04/26.
To enter a date, use the native date input, which shows it the way the person's own device does; say
any limit in the hint ("Today or later"). Store and send ISO dates.
Web: `ui.fmt.date / time / dateTime / num / ago / when` (React: `fmt`, `<When at>`). Native: the same `Intl` calls.

## L · Layout

**L1 · One shell.** Title bar (with a small landmark mark), side navigation, content, status line.
Up to 980px wide the window docks edge to edge. Up to 640px the header sticks to the top with a
**Menu** button, and the navigation opens as a full-width list.
Native: a stack header with the screen title; the navigation is a list screen or drawer, not tabs
with icons only. No status line (see X2).

**L2 · Group with fieldsets.** Related fields sit in a bordered group with a bold title. Labels in a
10em column beside the field on wide screens, stacked above it on phones.

**L3 · Respect safe areas.** Notch, rounded corners and home bar never cover content.
Web: `viewport-fit=cover` (ui.js adds it). Native: `SafeAreaView` / `react-native-safe-area-context`.

**L4 · Page header row.** The page heading on the left and the page's main action on the right,
on one row that wraps on phones. Page-level actions always live here, so people learn where to look.
Web: `.page-head` with an `h1` and buttons.

**L5 · Narrow by default, wide on purpose.** The window is 900px wide, which suits forms and
detail pages. Dashboards and tables with many columns add `wide` (1280px). Nothing else changes.
Web: `<div class="win wide">` (React: `<Shell wide>`). Native: not applicable.

**L6 · Solo pages.** Sign-in, sign-up, password reset and error pages (not found, server error)
have no shell: one centred card with the app name, then the legal links underneath. Error pages
reuse the empty/error state [S3] with a link back to somewhere useful.
Web: `<body class="solo">`, `<main class="card">`, `.brand`, then `.foot`.

**L7 · Account and legal links have fixed homes.** The account button sits at the right of the
title bar and opens a menu: who is signed in, Account settings, Switch account (only with more than
one), Sign out. Legal links (Privacy, Terms…) and the app version sit at the right of the status
line. On phones both move to the bottom of the Menu panel. Sign out does not ask "Are you sure?"
(signing back in undoes it), except through X7 when there are unsaved edits.
Web: `ui.init({ account, links, version })` builds both. Native: account and legal links on a Settings/Account screen.

**L8 · Look things up from anywhere.** In apps where people mostly come to find a value (a phone
number, an ID, an address), a search box in the title bar finds it across every record. Results
show the value; Enter or a click copies it, or opens the record. Arrow keys move; "/" jumps to the
box. Secrets never appear in search results [C7].
*Why:* the most common job takes one step instead of three (open list, find record, find field).
Web: `ui.search(find)`, where `find(q)` returns `{ label, value, copy }` or `{ label, href }`.

**L9 · Two columns on wide pages.** Facts people look up on the left (`.main`), things they act
on stacked on the right. On phones, one column in source order, so write the HTML in phone order
(most urgent first) and let `.main` move left on wide screens.
Web: `<div class="cols">` with one `.main` child.

**L10 · Split by how often things change, not how often they're seen.** Information that is read
all the time but edited rarely is shown read-only, each value one click to copy. Editing it lives
behind one **Configure** button, on its own page. Never show a whole record as disabled inputs.
*Why:* read-only views are denser and faster to scan, and no one edits by accident.

## C · Controls

**C1 · Big enough to hit.** Inputs, selects and buttons at least 38px tall on the web, 44pt/dp on
native. Checkboxes and radios 18px.

**C2 · One filled main action per area.** The button people most likely want is filled (ink
background, window-colour text, bold). Every other button is outlined. Destructive actions use
`danger` (err fill) and appear only inside a confirm dialog or as an explicitly labelled action.
Web: `class="primary"` or `type="submit"`; `class="danger"`.

**C3 · Native controls.** Use the platform's own inputs, selects, checkboxes and date pickers.
Only border, radius, padding and size are restyled.
*Why:* people already know how they work, and they are accessible for free.

**C4 · Focus is always visible.** 2px ink outline on keyboard focus. Never remove it without a replacement.

**C5 · Segmented control for 2–4 exclusive options** that should all be visible at once. The
pressed option is its own feedback; it shows no message.

**C6 · Busy buttons.** While an action runs, its button says what is happening ("Saving…"),
looks dimmed and ignores further clicks. When it finishes, the result appears beside it (X1).
*Why:* people who aren't technical click again when nothing seems to happen, and submit twice.
Web: `ui.busy(button, 'Saving…', async () => …)`; throw an `Error` inside it to report a failure.
Native: `Pressable` with `disabled` and the busy label; `accessibilityState={{ busy: true }}`.

**C7 · Secrets are masked and accountable.** Passwords and keys show as dots, with **Show** (which
hides them again after 30 seconds) and **Copy**. Each use is recorded on the record's timeline
(who, when). Better still, keep them in the password manager and link to the entry.
Web: `ui.secret(row, () => value, { onUse })`.

**C8 · Hide what someone can never do; disable what they can't do yet.**
- **Hide** it when this person's role never allows it. If a page would normally be editable, say so
  once at the top: "**Read-only.** Ask an admin if you need to change this."
- **Disable** it when something can be done about it, and always say what, in a visible hint beside it:
  "Remove its 5 devices first." If you can't name the reason, don't disable it.
- **Leave it enabled** when a form is incomplete. Let people press Save and show them what to fix [X4].
- Read-only fields can be selected and copied; disabled ones are dim. Neither has a field background.
The server still checks every action: hiding a button is not security.
*Why:* a grey button with no reason is a dead end, and a list of things you may never use is noise.
Web: `disabled` on the control, `.hint` linked with `aria-describedby`.

**C9 · Choosing files.** The kit covers the look and the words; the app does the upload. Use the native
file input. The hint says what's accepted and the size limit; check both as soon as a file is chosen
and put problems under the field [X4]. The submit button is busy with "Uploading…" [C6]; a failure keeps
the form [X9]. For several files, list each name and size with a Remove button.
Web: `<input type="file" accept>`. Native: the platform's picker.

## X · Feedback

**X1 · Feedback appears where the person is looking.** After a button does something, a short
message appears just above that button for about 1.6 s ("Copied", "Added new-device-1"), longer for
longer text. It grows away from the nearest screen edge and wraps, so it is never cut off and never
covers the next control.
The same text stays in the status line (X2).
Web: `ui.status(text, kind, button)`. Pass the button whenever the message comes after an `await`;
without one, it goes beside the button clicked in the last 800 ms, which covers simple handlers.
Native: a small inline text under or beside the button for ~1.6 s; for actions with Undo use a toast (X3).

**X2 · The status line only speaks when it has news.** Starts empty: no "Ready", no idle dot. It
keeps the last message until the next one. Its height is reserved so nothing jumps. Errors: ⚠
symbol, bold, err colour. Same size as UI text (14px).
Native: no status line; X1 and X3 cover it.

**X3 · Undo, not "Are you sure?"** Actions that can be reversed happen at once and show a toast
with **Undo** for ~6 s. The countdown waits while the pointer or keyboard is on it, and up to three
stack, so removing a second thing doesn't lose the first Undo. A confirm dialog is only for actions that can't be undone. In it, Cancel
is focused by default and the destructive button names the action ("Reset", "Delete 4 devices"),
never "OK".
Native: toast/snackbar with an Undo button; `Alert.alert` only for irreversible actions, with the destructive button `style: 'destructive'`.

**X4 · Validation beside the field.** An error appears under the field it belongs to, after the
person leaves the field, and clears as they type the fix. Submit checks everything, focuses the
first problem and reports the count in the status ("Fix 2 fields", kind `err`). Error text says
how to fix it, not just that it's wrong.
Required fields have a `*` after the label, with "* Required" once at the top of the form. Skip both
when every field is required, as on a sign-in page.
Web: put `required` on the input and the `*` appears by itself. `const check = ui.validate(form, rules)`,
then `if (!check(button)) return` on submit (React: `useValidate`). It writes `aria-invalid="true"` on the input and the
message in `.msg-err`; link that with `aria-describedby`.

**X5 · Help is visible.** A one-line hint under any field that isn't obvious, always shown
(`.hint`). A "?" button with a popover is only for the longer explanation. The "?" stays small so it
sits in the text; the area that responds to a tap is larger than it looks.
All explanatory text uses this one style, wherever it is: under a field, under buttons, under a table.
`.dim` is for secondary facts ("Updated 2 minutes ago"), not explanations.
*Why:* people who aren't technical rarely open a "?".

**X6 · Page notices.** A message about the whole page (read-only access, offline, maintenance,
a problem with this item) sits under the page header in a bordered strip with a coloured edge.
It always starts with a bold word that says what it is ("Read-only.", "Offline.") [F4]. Not
dismissable: it stays while the condition is true.
Web: `<div class="notice warn"><b>Offline.</b> …</div>`; kinds: none (info), `ok`, `warn`, `err`.

**X7 · Unsaved changes.** The first edit to a form puts "Unsaved changes" in the status line.
Leaving the page with unsaved edits asks first (the browser's own prompt). Saving or undoing the
changes clears it. This is the one place a confirmation beats Undo, because the edits can't be
brought back.
Web: `const g = ui.guard(form)`, then `g.clean()` after a successful save (React: `useUnsaved(dirty)`).

**X8 · When something is wrong, the page leads with it.** A record with a live problem opens
with an incident notice: what's wrong, since when, what still works, and the next actions as buttons (call, open the monitoring tool, add a note, create a
todo), with the most likely one as primary. If this item had a problem before, show when and link
to the notes from then. Say only what the data knows: "Still in range: humidity" rather than a guess at the
effect. If the data records a shared cause (a provider, a circuit), link the other records it hits:
one fault, one fix. When all is well, the same place holds one quiet line.
*Why:* during an incident people need the situation and the next step, not a history table.

**X9 · A failed save loses nothing and says so.** The form keeps everything typed, the button works
again, and a notice above the buttons stays until the next try: "**Not saved.** The server didn't
respond. Your changes are still here." Say why in plain words: offline, server problem, or changed by
someone else meanwhile (then offer to load the latest). Never clear the form, never leave the page,
and never rely on a message that fades. Where a change shows before the server has agreed (a ticked
todo), put it back and say so.
Web: throw an `Error` with the reason inside `ui.busy()`; in a form it does the rest.

## S · States

**S1 · Every data view has four states:** loaded, loading, empty, error. Design all four before
shipping.

**S2 · Loading is a skeleton of the real layout.** Placeholders sit where the content will be,
each exactly one line of text tall (a placeholder for a button is button height), so the cell's
padding and borders match the loaded row and nothing jumps. Shimmer is allowed (M2). No spinners for content; a spinner only for an action
that has no layout to show.
Web: `<span class="skel" style="width:60%">` inside the real cells. Native: a View with `height: lineHeight` and a bar inside it.

**S3 · Empty and error explain and offer the next step.** Empty: what's missing and a button to
fix it. Error: what went wrong, what to check, and **Retry** (`role="alert"`, err edge bar).

**S4 · Say how old the data is, and keep it when a refresh fails.** Data that changes by itself shows
"Updated 2 minutes ago" beside a **Refresh** button. If a refresh fails, leave the old data on screen
with a warning notice above it: "**Couldn't refresh.** Showing data from 17:30." The notice goes when a
refresh works. The error state [S3] is only for when there is nothing to show.
When data becomes too old to act on is for each app to decide.
Web: `.toolbar` with the button and `.count`, then `.notice warn` [X6]; `ui.fmt.when()` keeps the age up to date.

## D · Data

**D1 · Tables are real tables.** Header cells, sortable columns (button in the header,
`aria-sort`), sticky header inside a scroll box, whole row clickable when it opens or selects
something (with a real link or button inside for keyboards). On phones every row becomes a card
with the column name beside each value (`data-label`).
Native: a list of cards from the start; sort via a segmented control or a sort menu.

**D2 · Status is a pill:** coloured dot and a word ("Online", "Warning", "Offline").

**D3 · Lists longer than a screen get a filter bar.** One search box above the list and a count
("12 of 48"). The filter lives in the URL (`?q=`), so going back to the list restores it. When the
filter matches nothing, say so and offer **Clear filter**; don't show the "no items yet" state.
Web: `.toolbar` with `input[type=search]` and `.count`.

**D4 · A record's history is a timeline with notes.** Newest first: time, what kind (a pill for
outages, a bold word for the rest: Note, Todo, Changed, Viewed), what happened, who. People add
notes in a box above it. Outages, todos, configuration changes and secret views are added
automatically. A segmented filter above it (Notes · Outages · Changes · All, each with its count)
defaults to Notes and remembers the choice, because notes are what people come back for and
outages can be dozens of ups and downs. Show the last few, with **Show older**.
*Why:* notes turn the page into the record's memory, so the next person knows what was tried.
Web: `<ul class="timeline">` with four spans per `li`.

**D5 · Show live state, not settings.** Where something is monitored, show its state now (Up,
Down, Online, Offline) and since when. Whether it is monitored at all is a Configure concern [L10].

**D6 · Long lists: Show more by default, pages when people need their place.** Up to about 50 rows,
show them all. Beyond that show 50, then:
- **Show more** (default): adds the next 50 below and keeps the reader's place. For lists people skim or filter.
- **Pages** (Previous · Page 3 of 11 · Next): when people work through a list and come back to it, or
  there are many hundreds of rows. Keep the page in the URL (`?page=3`).
Never load more by itself on scroll: it hides the end of the list and can't be predicted. Filtering and
sorting apply to the whole list, not just the rows on screen, and go back to the start.
Web: `ui.pager(el, { total, page, size, pages, onPage })` in a `.pager` (React: `<Pager>`).
Native: `FlatList` with a "Show more" button as its footer.

## N · Navigation

**N1 · You always know where you are.** The current page in the nav is bold, tinted and has an
edge bar. A detail page marks its parent list as current.

**N2 · Detail pages have a way back.** A breadcrumb from the top level to the page's parent,
above the heading: "Sites › Site A" on a device page. Each link goes to that level, so the last one
goes up one level and the first goes to the top. Each level comes back as it was: same filters,
sort and scroll. The current page isn't in the trail; the heading already names it. On phones only
the parent shows ("‹ Site A"). Keep hierarchies to three levels or fewer.
Web: `ui.crumbs([{ href, label }, …])`; pages with an id pass `canonical` to `ui.init`.
Native: stack navigation's back button goes up one level.

**N3 · Keyboard users can skip the menu.** A "Skip to content" link is the first thing Tab reaches.

## M · Motion

**M1 · No page or navigation transitions.** A new page or screen just appears.
*Why:* transitions between pages felt jarring and slow.
Web: no `@view-transition`, no route animations. Native: `animation: 'none'` on stack screens (React Navigation / Expo Router).

**M2 · Small, purposeful motion only:** messages and toasts fade in (≤ 0.2 s) and the skeleton
shimmers. Nothing else moves. All of it stops under "reduce motion".

## P · Print

**P1 · Printing gives the content only:** no window frame, navigation, status line or buttons;
tables break cleanly across pages; always light.

---

## Checklist before a screen is done

- [ ] No raw colours or font sizes; tokens only (F2)
- [ ] Works in light and dark (F3)
- [ ] Every colour signal also has a word or symbol (F4)
- [ ] Values in mono (T2)
- [ ] Targets ≥ 38px web / 44pt native (C1)
- [ ] Exactly one primary action per area (C2); page actions in the header row (L4)
- [ ] Async actions use busy buttons (C6); forms warn about unsaved edits (X7)
- [ ] Dates and numbers use the shared formatters (T3)
- [ ] A live problem leads the page with next steps (X8); read-only facts, editing behind Configure (L10)
- [ ] Every action gives feedback beside its button or a toast (X1, X3)
- [ ] Disabled actions say why; actions this person can never use are hidden (C8)
- [ ] A failed save keeps the form and says why (X9); lists over 50 rows have Show more or pages (D6)
- [ ] Reversible actions offer Undo; only irreversible ones confirm (X3)
- [ ] Fields that aren't obvious have a visible hint (X5); errors sit under their field (X4)
- [ ] Loaded, loading, empty and error states exist (S1–S3); live data says how old it is (S4)
- [ ] Usable at 375px wide and with a keyboard alone (L1, C4, N3)
- [ ] No page transitions (M1)
