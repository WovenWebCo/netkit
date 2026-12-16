# Adopting the kit in an app

Steps for a person or an agent. Do them in order; each step leaves the app working.

## 0. Pick the path

| The app is… | Use | Read |
|---|---|---|
| Plain HTML, server templates (PHP, Django, Rails, Jinja, Blade), vanilla JS | `web/ui.css` + `web/ui.js` | `docs/MARKUP.md`, `web/example.html` |
| React, Next.js, Remix, Vite + React | `web/ui.css` + `web/react/ui-react.tsx` | `docs/MARKUP.md`, the comments in `ui-react.tsx` |
| Vue, Svelte, Astro, Solid, Angular | `web/ui.css`; port the behaviour in `ui.js` (status, toast, menu, breadcrumb) to the framework | `docs/MARKUP.md` |
| Electron, Tauri, Capacitor, Ionic | Same as the framework inside them | |
| React Native / Expo (native) | `native/tokens.ts` + the Native lines in `spec/SPEC.md` | `native/README.md` |
| Flutter | `spec/tokens.json` + the Native lines in `spec/SPEC.md` | `native/README.md` |

## 1. Bring the files in

Install the kit at a pinned version, or link the two web files; `README.md` has the steps. Don't edit
the installed copy: if something must change, change it in the kit repo and upgrade, so every app
stays on the same rules.

- Web: load `ui.css` once, globally, and **first**, before any app CSS.
- Add the theme line to `<head>` so a saved Dark/Light choice applies before first paint:
  `ui.js` and `ui-react.tsx` (`themeScript`) both contain it.

## 2. Remove what competes

- Remove other UI CSS: Tailwind preflight, Bootstrap, component-library themes, CSS resets.
  Mixing them causes conflicts that look like kit bugs.
- If removing a library isn't possible yet, scope it to the screens not yet converted.
- Remove page/route transition animations [M1].

## 3. Wrap the app in the shell [L1]

Plain HTML: the markup in `docs/MARKUP.md` and `ui.init({ pages, icons, account, links, version })`. `demo/app.js` shows a whole app's setup in one file.
React: `<UiProvider><Shell title pages current account links version>…</Shell></UiProvider>`. In Next.js pass `Link={Link}`.
Add the solo pages (sign-in, not found, server error) [L6] and the Privacy and Terms pages the footer links to [L7].

## 4. Convert screen by screen

For each screen:

1. Group fields into `fieldset`s with a `.grid` [L2].
2. Pick its one primary action; everything else outlined [C2].
3. Replace confirms on reversible actions with Undo toasts [X3].
4. Route all feedback through `status(text, kind, button)` [X1][X2]; wrap async actions in `busy()` [C6]; add `guard()` to forms that can lose work [X7].
   Then: Page actions into a `.page-head` [L4]; page-wide conditions into a `.notice` [X6]; long lists get a filter bar [D3]; detail pages get breadcrumbs [N2]; dates and numbers through `fmt` [T3].
5. Add visible hints to fields that aren't obvious [X5]; move errors under their fields [X4].
6. Give every data view its four states [S1–S3].
7. Tables: `.data` with `data-label` on every cell [D1]; values in `.mono` [T2].
8. Delete the screen's old CSS. Anything still needed becomes a token-based rule (ask first: does the spec already cover it?).
9. Run the checklist at the end of `spec/SPEC.md`.

## 5. Check

- Light, dark, 375px wide, 1280px wide, keyboard only, print preview.
- `node scripts/tokens.mjs --check` in the kit repo if tokens were touched.
