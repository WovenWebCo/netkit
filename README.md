# UI kit · 1.4.2

A plain, calm, utility-first UI for tools used by people who aren't technical. Utility first, with as little CSS as possible.

- **Rules:** `spec/SPEC.md`, for every platform
- **Tokens:** `spec/tokens.json`, the single source of colours, sizes and fonts
- **Web:** `web/ui.css` (one file, no build) + `web/ui.js` (vanilla) or `web/react/ui-react.tsx` (React/Next.js)
- **Native:** `native/tokens.ts` + `native/README.md` (React Native / Expo)
- **Try it:** `npx serve .`, then open `/demo/` (a working app; **Every rule** in its menu says where to see each one) or `/web/example.html` (one page)
- **Adopting it in an app:** `docs/ADOPTING.md`

| Platform | What you get |
|---|---|
| Plain HTML, templates, vanilla JS | Everything: CSS + behaviour |
| React, Next.js | Everything: CSS + React components |
| Vue, Svelte, Astro, Electron, Tauri | CSS; port the small behaviour file |
| React Native / Expo, Flutter | Tokens + rules; build thin components from the pattern map |

## Using it

Replace `YOUR-NAME` with the GitHub account this repo is in. Pin a version, so upgrades only happen when you choose.

**React or Next.js**

```bash
npm i github:YOUR-NAME/ui-kit#v1.4.2
```

```js
// next.config.js: the kit ships its React file uncompiled
module.exports = { transpilePackages: ['ui-kit'] };
```

```tsx
// app/layout.tsx
import 'ui-kit/ui.css';            // first, before any other CSS
import { AppShell } from './app-shell';

// Applies a saved Light/Dark choice before the page first shows
const theme = "try{const t=localStorage.getItem('ui-theme');if(t&&t!=='auto')document.documentElement.dataset.theme=t}catch{}";

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{ __html: theme }} /></head>
      <body><AppShell>{children}</AppShell></body>
    </html>
  );
}
```

```tsx
// app/app-shell.tsx
'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Shell, UiProvider } from 'ui-kit/react';

const PAGES = [{ href: '/', label: 'Home' }, { href: '/settings', label: 'Settings' }];

export function AppShell({ children }: { children: React.ReactNode }) {
  return <UiProvider><Shell title="My app" pages={PAGES} current={usePathname()} Link={Link}>{children}</Shell></UiProvider>;
}
```

Everything in `ui-kit/react` is for client components, `fmt` included.

**Plain HTML, PHP or any template**: no install.

```html
<link rel="stylesheet" href="https://cdn.jsdelivr.net/gh/YOUR-NAME/ui-kit@v1.4.2/web/ui.css">
<script src="https://cdn.jsdelivr.net/gh/YOUR-NAME/ui-kit@v1.4.2/web/ui.js"></script>
```

Or copy those two files into the project. The page markup is in `docs/MARKUP.md`.

**With a coding agent**, add this to the project's `CLAUDE.md` or `AGENTS.md`:

```markdown
## UI
This app uses ui-kit. Before any UI work, read node_modules/ui-kit/AGENTS.md and
node_modules/ui-kit/spec/SPEC.md and follow them. Working examples: node_modules/ui-kit/demo/
(demo/rules.html says where each rule is shown). Never edit node_modules: if the kit needs a
change, stop and describe it.
```

**Upgrading:** read `CHANGELOG.md`, then install the new tag.

## Changing it

After changing `spec/tokens.json`, run `node scripts/tokens.mjs`. Agents: start at `AGENTS.md`.
