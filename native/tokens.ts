// Generated from spec/tokens.json by scripts/tokens.mjs. Do not edit by hand.
// React Native / Expo. Pick a palette with useColorScheme(): colors[scheme ?? 'light'].
import { Platform } from 'react-native';

export const colors = {
  light: {
    bg: '#e5e4e1',
    nav: '#edece9',
    win: '#f7f6f4',
    field: '#fdfdfc',
    ink: '#141414',
    dim: '#4d4d4f',
    line: '#a8a7a3',
    sel: '#3d4148',
    cur: '#d9d8d4',
    accent: '#4b5058',
    err: '#b42318',
    ok: '#2f7a47',
    warn: '#8a5a00',
    onErr: '#ffffff',
  },
  dark: {
    bg: '#121212',
    nav: '#171718',
    win: '#1c1c1d',
    field: '#111112',
    ink: '#e9e9e9',
    dim: '#a6a6a8',
    line: '#4a4a4d',
    sel: '#c4c7cc',
    cur: '#323337',
    accent: '#9aa0a8',
    err: '#ff8a80',
    ok: '#6fcf8f',
    warn: '#f0b86e',
    onErr: '#000000',
  },
} as const;

export const size = {
  fontSize: 16,
  fontSizeSmall: 14,
  h1: 20,
  lineHeight: 1.45,
  target: 38,
  targetNative: 44,
  check: 18,
  radiusControl: 4,
  radiusGroup: 5,
  radiusWindow: 6,
  radiusDialog: 8,
  space1: 4,
  space2: 6,
  space3: 10,
  space4: 12,
  space5: 16,
} as const;

export const font = {
  font: Platform.select({ ios: undefined, android: undefined, default: undefined }),
  mono: Platform.select({ ios: "Menlo", android: "monospace", default: undefined }),
} as const;

export type Palette = { [K in keyof typeof colors.light]: string };
