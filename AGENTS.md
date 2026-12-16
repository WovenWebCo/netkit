# AGENTS.md

Instructions for coding agents working in this repo, or in an app that uses it.

## What this is

A UI kit: one set of UI/UX rules, applied the same way across web and native apps. Plain, dense,
calm utility style for people who aren't technical. The rules are the product; the CSS and
components are one implementation of them.

## Read in this order

1. `spec/SPEC.md` — the rules, each with an ID (`[C2]`, `[X3]`…). **Authoritative.** If code and spec disagree, the spec wins; fix the code.
2. `spec/tokens.json` — every colour, size and font. The only source of these values.
3. Then by platform:
   - **Web (any framework):** `docs/MARKUP.md` (the HTML/class contract), `web/ui.css`, `web/example.html` (every pattern, working), `demo/` (patterns across pages; `demo/rules.html` says where each rule is shown).
   - **Vanilla JS:** `web/ui.js`.
   - **React / Next.js:** `web/react/ui-react.tsx`.
   - **React Native / Expo / Flutter:** `native/README.md`, `native/tokens.ts`.
4. Converting an existing app: `docs/ADOPTING.md`.

## File map

```
AGENTS.md              this file
CLAUDE.md              points here
README.md              short human intro
spec/SPEC.md           rules with IDs + done checklist
spec/tokens.json       single source of truth for tokens
web/ui.css             the entire web stylesheet (token block is generated)
web/ui.js              vanilla shell behaviour, exposes window.ui
web/react/ui-react.tsx React adapter: UiProvider, useUi, Shell, StatusLine, Crumbs, Seg, Skel, Pager, Search, SecretCells, useValidate
web/example.html       reference page using every pattern
demo/                  multi-page app showing every rule; rules.html is the index (rule ID → page)
CHANGELOG.md           what changed in each kit version
native/tokens.ts       generated tokens for React Native / Expo
native/README.md       how each rule maps to native
docs/MARKUP.md         web markup contract: elements, classes, attributes
docs/ADOPTING.md       step-by-step conversion of an existing app
scripts/tokens.mjs     regenerates token copies; --check for CI
```

## Hard rules

- **Never** hard-code a colour, font size, radius or font in app code. Use tokens (CSS variables / `native/tokens.ts`). [F2]
- **Never** edit the block between `tokens:start` and `tokens:end` in `web/ui.css`, or `native/tokens.ts`. Edit `spec/tokens.json`, then run `node scripts/tokens.mjs`.
- **Never** add page or route transitions. [M1]
- **Never** add decoration: gradients, glass, extra shadows, decorative icons, colour that carries no meaning. [F1][F4]
- **Never** use colour as the only signal. Add a word or symbol. [F4]
- Keep CSS bare. Before adding a rule, check whether an existing class covers it. New rules go in `web/ui.css`, in the right numbered section, built from tokens, with the spec ID in a comment.
- Components are thin: they render the classes in `docs/MARKUP.md` and add behaviour. No style props, no inline styles except data-driven widths (e.g. skeleton width).
- One primary button per area [C2]; page actions go in `.page-head` [L4]. Reversible actions use Undo, not confirm [X3]. All feedback goes through `status(text, kind, button)` or a toast [X1][X2]; pass the button after any `await`.
- Async actions use `busy()` [C6]. Forms that can lose work use `guard()` / `useUnsaved()` [X7].
- Format every date, time and number with `fmt` [T3]; never `toLocaleString()` ad hoc.
- Disabled needs a visible reason; never disable Save because a form is incomplete [C8]. Validate with `validate()` / `useValidate()` [X4].
- `ui.fmt`, `busy`, `flash` and `validate` in `web/ui.js` and their twins in `web/react/ui-react.tsx` are the same code: change both together.
- Every data view ships with loaded, loading, empty and error states [S1].

## Versions

The kit version is in `package.json`, `spec/tokens.json` (`_kit_version`), the first line of
`web/ui.css`, `web/ui.js` (`ui.version`) and `web/react/ui-react.tsx`. Bump all of them together and add an entry to
`CHANGELOG.md`: what changed, which rule IDs, and what apps must do to upgrade. Minor version for
additions, major for anything an app has to change.

## Changing the rules

The spec is shared by every app using the kit. To change a rule: edit `spec/SPEC.md` (keep the ID;
add new IDs at the end of their section, never renumber), update the code that cites it, update
`docs/MARKUP.md` and `native/README.md` if affected, and say in the commit what changed and why.

## Definition of done (any UI change)

- [ ] The checklist at the end of `spec/SPEC.md` passes
- [ ] `node scripts/tokens.mjs --check` passes
- [ ] Checked in light and dark, at 375px and 1280px wide, and with the keyboard alone
- [ ] `web/example.html` and `demo/` still work if `ui.css` or `ui.js` changed
- [ ] A new rule is shown in `demo/` and listed in `demo/rules.html`
- [ ] `CHANGELOG.md` updated if the kit itself changed

## Browser support

Web needs 2024+ browsers: `light-dark()`, `color-mix()`, `:has()`. Popover anchoring degrades to a
centred popover where unsupported.
