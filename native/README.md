# React Native / Expo

`web/ui.css` cannot be used here: React Native has no CSS and no DOM. (Expo **web** builds can
use the web kit, but the native app can't.) What carries over is everything that isn't CSS:

1. **Tokens** — `native/tokens.ts`, generated from `spec/tokens.json`. Same colours, sizes and fonts as the web.
2. **Rules** — `spec/SPEC.md`. Every rule has a **Native** line saying how it lands here.

There are no prebuilt native components in this kit yet. Build them in the app from the tokens
and the table below, keep them thin, and give them the same names as the web patterns so an agent
can match them up.

## Using the tokens

```tsx
import { useColorScheme, StyleSheet } from 'react-native';
import { colors, size, font } from '<path-to-kit>/native/tokens';

const c = colors[useColorScheme() ?? 'light'];
const styles = StyleSheet.create({
  body:  { fontSize: size.fontSize, lineHeight: size.fontSize * size.lineHeight },
  value: { fontFamily: font.mono, fontVariant: ['tabular-nums'] },
});
// colour at render: <Text style={[styles.body, { color: c.ink }]}>
```

For the Auto / Light / Dark setting [F3], store the choice and use it instead of `useColorScheme()` when it isn't Auto.

## Pattern map

| Web pattern | Native equivalent | Notes |
|---|---|---|
| `.win` shell [L1] | Stack navigator + `SafeAreaView` | Screen title in the header. No status line |
| `nav` [L1][N1] | A list screen or drawer with text labels | Current item bold with a `sel` edge bar |
| Page transitions [M1] | `animation: 'none'` in screen options | React Navigation and Expo Router both support it |
| `fieldset` [L2] | `View` with 1px `line` border, `radiusGroup`, bold title `Text` | |
| Inputs [C1][C3] | `TextInput`, `minHeight: size.targetNative`, 1px `line` border, `radiusControl` | Use the platform pickers and switches |
| `button.primary` [C2] | `Pressable`, `backgroundColor: c.ink`, text `c.win` bold, `minHeight: size.targetNative` | One per screen area |
| `button` | `Pressable`, `backgroundColor: c.field`, 1px `c.line` border, text `c.ink` | Pressed: `c.cur` |
| `button.danger` | `Alert.alert` button with `style: 'destructive'` | Only for irreversible actions [X3] |
| Message beside button [X1] | Small `Text` next to or under the button for ~1.6 s | |
| `.toast` with Undo [X3] | Snackbar-style `View` at the bottom, above the home indicator | ~6 s |
| `.hint` [X5] | `Text` in `c.dim`, 0.9 × font size, under the field | Always visible |
| `.msg-err` [X4] | `Text` in `c.err` with "⚠ " under the field; red left border on the input | Show after blur |
| `.skel` [S2] | `View` with `height: fontSize × lineHeight`, bar inside at 0.7em high | Shimmer via `Animated` loop; stop when reduce motion is on (`AccessibilityInfo.isReduceMotionEnabled`) |
| `.state` / `.state.is-err` [S3] | Centred `View` with title, text and a primary button; error version with `err` left border | |
| `table.data` [D1] | `FlatList` of cards, column name beside each value | Sort via a segmented control |
| `.pill` [D2] | Dot `View` (7×7, round) + `Text` | |
| Busy button [C6] | `Pressable` with `disabled`, label "Saving…", `accessibilityState={{ busy: true }}` | |
| `.page-head` [L4] | Header title + `headerRight` action in the stack navigator | |
| `.notice` [X6] | `View` with a 4px coloured left border and a bold lead word, under the header | |
| Unsaved changes [X7] | React Navigation `beforeRemove` listener, or Expo Router `usePreventRemove` | Ask before discarding |
| Account menu [L7] | An Account section on the Settings screen: who, Switch account, Sign out | Plus Privacy, Terms and version at its foot |
| Solo pages [L6] | Sign-in screen outside the main stack; error states as full screens | |
| Filter bar [D3] | `TextInput` above the `FlatList` with a count `Text` | Keep the query in navigation params |
| Breadcrumbs [N2] | Not used: the back button goes up one level | Keep stacks ≤ 3 deep |
| Formatting [T3] | The same `Intl.DateTimeFormat` / `NumberFormat` / `RelativeTimeFormat` calls as `ui.fmt` | Hermes supports Intl |
| Title-bar search [L8] | A search field at the top of the main list screen; results copy on tap | Keep secrets out of results |
| `.cols` [L9] | Not used: one column, in the same order as the web page's HTML | |
| Configure [L10] | A separate screen from the record's header button | |
| Secret [C7] | Masked `Text` + Show (auto-hide after 30 s) + Copy; log each use | Or open the password manager entry |
| Incident notice [X8] | The notice pattern at the top of the record screen, with action buttons; Call uses `Linking.openURL('tel:…')` | |
| `.timeline` [D4] | `FlatList` of rows: time, kind, text, who; note `TextInput` above | |
| Refreshing [S4] | Pull to refresh plus "Updated …" text; on failure keep the list and show the `.notice` pattern above it | |
| `.pager` [D6] | "Show 50 more" button as `ListFooterComponent`; pages are rarely needed | No automatic loading on scroll |
| Disabled / hidden actions [C8] | `disabled` plus a visible reason in `c.dim`; hide what the role never allows | |
| Failed save [X9] | `.notice` pattern above the buttons, stays until the next try | Keep the form's state |
| File input [C9] | The platform's document or image picker | |
| `.seg` [C5] | Row of `Pressable`s in one bordered group | Selected: tinted background, bold |

## Flutter

`spec/tokens.json` is plain JSON, so a Flutter `ThemeData` can be generated from it the same way
`scripts/tokens.mjs` writes `tokens.ts`. Add an output to that script if you need it, and follow
the Native lines in the spec for behaviour.
