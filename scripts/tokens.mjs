#!/usr/bin/env node
// Generates the token copies from spec/tokens.json. No dependencies.
//   node scripts/tokens.mjs          rewrite web/ui.css token block + native/tokens.ts
//   node scripts/tokens.mjs --check  exit 1 if either copy is out of date (use in CI)
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const tokens = JSON.parse(readFileSync(join(root, 'spec/tokens.json'), 'utf8'));
const check = process.argv.includes('--check');
const camel = s => s.replace(/-(\w)/g, (_, c) => c.toUpperCase());

// web/ui.css: replace everything between the two marker comments
const START = '/* tokens:start', END = '/* tokens:end */';
const css = [
  `${START} — generated from spec/tokens.json by scripts/tokens.mjs. Do not edit by hand. */`,
  ':root{',
  ' color-scheme:light dark;',
  ...Object.entries(tokens.color).map(([k, v]) => ` --${k}:light-dark(${v.light},${v.dark});`),
  ...Object.entries(tokens.size).map(([k, v]) => ` --${k}:${v.value}${v.unit};`),
  ...Object.entries(tokens.font).map(([k, v]) => ` --${k}:${v.web};`),
  ' accent-color:var(--accent);',
  '}',
  END,
].join('\n');

const cssPath = join(root, 'web/ui.css');
const oldCss = readFileSync(cssPath, 'utf8');
const a = oldCss.indexOf(START), b = oldCss.indexOf(END);
if (a < 0 || b < 0) throw new Error('web/ui.css is missing the tokens:start / tokens:end markers');
const newCss = oldCss.slice(0, a) + css + oldCss.slice(b + END.length);

// native/tokens.ts: whole file
const fam = v => (v === 'System' ? 'undefined' : JSON.stringify(v));
const pick = mode => Object.entries(tokens.color).map(([k, v]) => `    ${camel(k)}: '${v[mode]}',`).join('\n');
const ts = `// Generated from spec/tokens.json by scripts/tokens.mjs. Do not edit by hand.
// React Native / Expo. Pick a palette with useColorScheme(): colors[scheme ?? 'light'].
import { Platform } from 'react-native';

export const colors = {
  light: {
${pick('light')}
  },
  dark: {
${pick('dark')}
  },
} as const;

export const size = {
${Object.entries(tokens.size).map(([k, v]) => `  ${camel(k)}: ${v.value},`).join('\n')}
} as const;

export const font = {
${Object.entries(tokens.font).map(([k, v]) => `  ${camel(k)}: Platform.select({ ios: ${fam(v.ios)}, android: ${fam(v.android)}, default: undefined }),`).join('\n')}
} as const;

export type Palette = { [K in keyof typeof colors.light]: string };
`;
const tsPath = join(root, 'native/tokens.ts');
let oldTs = '';
try { oldTs = readFileSync(tsPath, 'utf8'); } catch {}

if (check) {
  const stale = [newCss !== oldCss && 'web/ui.css', ts !== oldTs && 'native/tokens.ts'].filter(Boolean);
  if (stale.length) { console.error('Out of date: ' + stale.join(', ') + '. Run: node scripts/tokens.mjs'); process.exit(1); }
  console.log('Tokens in sync.');
} else {
  writeFileSync(cssPath, newCss);
  writeFileSync(tsPath, ts);
  console.log('Wrote web/ui.css token block and native/tokens.ts');
}
