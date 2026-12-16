# Markup contract (web)

`web/ui.css` styles plain HTML elements plus the classes below. Nothing else. If you are writing
React, Vue, Svelte or templates, output this same markup; the framework doesn't matter to the CSS.
Working examples: `web/example.html` (one page, every pattern) and `demo/` (a multi-page app;
its `rules.html` lists every rule and where to see it).

## Page shell [L1]

```html
<div class="win">
  <div class="title">App name - Page name</div>
  <nav id="nav"></nav>              <!-- ui.init() fills it; or render <a> links yourself -->
  <main> … </main>
  <div class="status" id="status"></div>
</div>
```

- `class="win wide"` for dashboards and wide tables [L5].
- Status line: `ui.init()` fills `#status` with `<span class="msg" role="status">` (messages) and `<span class="foot">` (legal links and version) [X2][L7].
- Account [L7]: `ui.init({ account })` adds `button.acct[popovertarget=acct-menu]` to `.title` and a `div.acct-menu[popover]` to `<body>`; on phones the same items appear in `nav .nav-extra`.
- Nav links: `<a href>` containing an optional `<svg class="ico" viewBox="0 0 16 16">` and a `<span>` label. Divider: `<hr>`.
- Current page: `aria-current="page"` on its link. On a detail page, `aria-current="true"` on the parent list's link.
- Phone menu: a `<button class="menu-btn">` inside `.title`; toggling the `data-open` attribute on `.win` shows the nav.
- Skip link: `<a class="skip" href="#main">Skip to content</a>` as the first child of `<body>`.
- Breadcrumb [N2]: `<div class="crumbs"><a href="sites.html">Sites</a><span aria-hidden="true">›</span><a href="site.html?id=a">Site A</a></div>` at the top of `<main>`: root to parent, not the current page. `ui.crumbs(trail)` builds it.

## Page parts [L4][X6][D3]

```html
<div class="page-head"><h1>Site A</h1><button class="primary">Add device</button></div>
<div class="notice warn"><b>2 devices offline.</b> sw-site-b, ap-office-02.</div>   <!-- kinds: (none) ok warn err -->
<div class="toolbar"><input type="search" aria-label="Filter devices"><span class="count" aria-live="polite">4 of 12</span></div>
```

## Long lists [D6]

```html
<div class="pager" id="pager" aria-live="polite"></div>   <!-- under the table; ui.pager() fills it -->
```

```js
// Show more: rows = list.slice(0, page * 50).  With pages: true: rows = list.slice((page - 1) * 50, page * 50)
ui.pager(pagerEl, { total: list.length, page, onPage(p) { page = p; render(); } });
```

## Record pages [L8–L10][X8][D4][C7]

```html
<!-- Two columns: write in phone order; .main moves left on wide screens -->
<div class="cols">
  <fieldset><legend>Monitoring</legend>…</fieldset>
  <fieldset class="main"><legend>Contact and IDs</legend>
    <table class="kv">
      <tr><td>Phone</td><td>020 7946 0410</td><td class="act"><button type="button">Copy</button></td></tr>
      <tr><td>Door code</td><td><span class="secret-val"></span></td>
          <td class="act"><button type="button" data-show>Show</button> <button type="button" data-copy>Copy</button></td></tr>
    </table>
  </fieldset>
  <fieldset><legend>Todos</legend><ul class="checklist"><li><label><input type="checkbox"><span>Label the cabinet</span></label></li></ul></fieldset>
</div>

<!-- Incident: a notice with next steps -->
<div class="notice err" role="alert"><b>Temperature too cold.</b> Since 15:00 (25 min). Still in range: humidity.
  <p>Last time: 27 Oct 2026, was too cold for 50 min. <button type="button" class="link">See notes</button></p>
  <div class="row"><button class="primary">Call keeper</button><button>Open sensor</button></div></div>

<!-- Timeline: time · kind · what · who -->
<ul class="timeline"><li><span><time …>25 minutes ago</time></span><span class="pill err">Alert</span><span>Temperature went below 20 °C.</span><span class="by">Sensor</span></li></ul>
```

The title-bar search is built by `ui.search(find)`: `.search` with an `input[role=combobox]` and a `ul[role=listbox]`.
Key/value tables with a `td.act` column become label-above-value cards on phones.

## Solo pages [L6]

```html
<body class="solo">
  <main class="card"><p class="brand">App name</p><h1>Sign in</h1> … </main>
  <p class="foot"><a href="privacy.html">Privacy</a> · <a href="terms.html">Terms</a> · v1.4.2</p>
</body>
```

## Groups and fields [L2][X4][X5]

```html
<fieldset><legend>Group title</legend>
  <div class="grid">
    <label for="x">Label</label>
    <div>
      <input id="x" aria-describedby="x-hint x-err">
      <small class="hint" id="x-hint">Short, always-visible help</small>
      <div class="msg-err" id="x-err"></div>          <!-- empty = hidden -->
    </div>
  </div>
  <div class="row"><button type="submit">Save</button><button type="button">Cancel</button></div>
</fieldset>
```

| Class / attribute | Meaning |
|---|---|
| `.grid` | Label column + field column; stacks on phones |
| `.row` | Horizontal group that wraps (buttons, checkboxes) |
| `.hint` | All explanatory text: under a field, buttons or a table [X5] |
| `.msg-err` + `aria-invalid="true"` on the input | Field error |
| `button.help[popovertarget]` + `[popover].tip` | "?" with a longer explanation |
| `.seg` with `button[value]` | Segmented control; `ui.seg(el, value, onPick)` sets `aria-pressed` [C5] |
| `required` on an input | Adds `*` to its label; put `<p class="hint">* Required</p>` at the top of the form [X4] |
| `disabled` + a `.hint` saying why | Can't be used yet [C8] |
| `readonly` | Can be selected and copied, not changed [C8] |

## Buttons [C2]

| Markup | Use |
|---|---|
| `<button class="primary">` or `<button type="submit">` | The one main action in this area |
| `<button>` | Everything else |
| `<button class="danger">` | Destructive, inside a confirm dialog |

Feedback above a button: `ui.status(text, kind, button)`. It sets `data-flash`, `data-kind` and
`data-flash-at` (start/end) on the button for 1.6 s. Busy: `ui.busy(button, 'Saving…', fn)` sets
`aria-busy` and `aria-disabled` while `fn` runs [C6]. If `fn` throws inside a form, it puts
`<div class="notice err" role="alert" data-failed>` above the button's `.row` until the next try [X9].

## Text

| Class | Use |
|---|---|
| `.mono` | Values: IPs, IDs, codes, figures |
| `<time datetime title>` | Relative time with the exact time on hover; `ui.fmt.when(d)` writes it [T3] |
| `code` | Code or class names in prose |
| `.dim` | Secondary facts ("Updated 2 minutes ago"); explanations use `.hint` |
| `.sr-only` | Text for screen readers only |
| `.pill.ok` / `.warn` / `.err` | Status with a coloured dot and a word |

## Tables [D1]

Key/value: `<table class="kv"><tr><td>Label</td><td>value</td></tr></table>`.

Data table:

```html
<div class="table-wrap">          <!-- scroll box with sticky header -->
  <table class="data">
    <thead><tr><th aria-sort="ascending"><button type="button" class="sort">Name</button></th>…</tr></thead>
    <tbody>
      <tr data-href="item.html?id=1">        <!-- or class="clickable" when the row selects -->
        <td data-label="Name"><a href="item.html?id=1">…</a></td>   <!-- a real link (or button.link) for keyboards; data-label: the column name shown on phone cards -->
        <td class="act"><button type="button">Remove</button></td>
      </tr>
    </tbody>
  </table>
</div>
```

## States [S1–S3]

```html
<!-- Loading: the real table with skeletons in the cells -->
<td data-label="Name"><span class="skel" style="width:70%"></span></td>
<td class="act"><span class="skel"></span></td>   <!-- button-height placeholder; elsewhere use class="skel btn" -->

<!-- Empty -->
<div class="state"><strong>No devices yet</strong><p>Devices you add will be listed here.</p><button class="primary">Add a device</button></div>

<!-- Error -->
<div class="state is-err" role="alert"><strong>Couldn't load devices</strong><p>What to check.</p><button class="primary">Retry</button></div>
```

## Refreshing [S4]

```html
<div class="notice warn" role="status"><b>Couldn't refresh.</b> Showing data from 17:30.</div>   <!-- only after a failure -->
<div class="toolbar"><button type="button">Refresh</button><span class="count">Updated <time data-ago …>2 minutes ago</time></span></div>
```

## Overlays [X3]

- Toast: `ui.toast('Removed fw-01', 'Undo', undoFn)`. Markup is `.toast` (a `<span>` and an optional `<button>`) inside one `.toasts`, which stacks up to three.
- Confirm dialog: native `<dialog>` with `<form method="dialog">`, `<h2>`, `.dlg-body`, `.dlg-actions` (Cancel with `autofocus`, then `button.danger` naming the action).

## Theme [F3]

`data-theme="light"` or `"dark"` on `<html>` forces a scheme; no attribute follows the system.
