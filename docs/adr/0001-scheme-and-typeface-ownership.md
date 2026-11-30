# ADR 0001: The library owns colour schemes and the type-face names

- Status: accepted (owner decision on issue #65)
- Date: 2026-11-30

## Context

An app that vendors components (see `docs/vendoring.md`) carried its own platform colour schemes, a
high-contrast variant of them, and a seam that applies the text face on the web. The question was whether
those belong in this library or stay with the consumer.

## Decision

The library owns both, inside the library:

1. **Colour schemes.** Every scheme, including any platform or brand scheme worth sharing, lives in
   `src/theme/schemes/` (generated from `tokens/themes.json`) and is reached through `theme-schemes.js`. High
   contrast is not a second scheme file: it is derived at runtime from any scheme by `contrastAdjust` and the
   `contrast` prop (`standard`, `medium`, `high`), so a platform scheme gets it for free.
2. **Type faces.** The names components use for text come from one map, `typeface` in `src/theme/tokens.js`
   (`brand`, `plain`, `mono`, `variable`), delivered to components as `useTheme().typeface`.

## Current state, stated plainly

- The catalogue has about a hundred schemes plus the futurist layer. Each carries light and dark maps with
  the core M3 roles (primary, secondary, tertiary, error, the surface family, outline, inverse roles, shadow,
  scrim). Some older schemes omit `background`, the secondary/tertiary "fixed" roles and the status roles;
  status roles are added at resolution time.
- No scheme is named or grouped as a "platform" scheme today. A new one is added the same way as any other:
  through `tokens/themes.json` and the generator, with the AA contrast checks the other schemes pass.
- The RN seam (`src/rn.ts`) does not inject a font. It is a pure re-export. Nothing in the library loads font
  files: on the web the faces come from `tokens/typography.css`; on device the app must link fonts whose
  PostScript names match `typeface`. An automatic web text-face injection is not implemented; if it is
  added, it belongs in the library (a seam or a provider), is idempotent, and is overridable as described below.

## The contract consumers rely on

- A scheme is `{light, dark}`, each a flat map of role name to `#rrggbb`. The core roles listed above are
  always present in a catalogue scheme.
- `useTheme().colors` is the resolved map after contrast and variant processing; read colour from it, never
  from the scheme file.
- `useTheme().typeface` is a map of four PostScript names; components read faces from it, never hard-code them.
- Both are pinned by `src/theme/ownership.test.js`.

## Extension points that exist

- `<ThemeProvider theme="slug">`: a catalogue scheme.
- `<ThemeProvider scheme={{light, dark}}>`: a hand-built scheme. This is how an app supplies its own palette.
- `<ThemeProvider seed="#hex" variant="vibrant">`: a generated scheme from any seed.
- `<ThemeContext.Provider value={...}>` from `ThemeContext.jsx`: bypasses the catalogue entirely. Spread the
  result of `useTheme()` and replace `typeface` to override the faces:
  `value={{...theme, typeface: {...theme.typeface, brand: 'MyFont-Regular'}}}`.
- `blur.tsx`: replace the file to use a native blur.

## Not supported

- Editing `rn.ts` to inject fonts or colours. The seam is a boundary, not a theme layer; a copy that does so
  is on its own when the library changes it.
- Per-component font-family props. Faces are theme-wide.
- Loading, bundling or downloading font files. Google Sans is never committed; Roboto is the fallback.
- A separate "high contrast scheme" file per scheme. Use the `contrast` prop.
- Mutating a scheme object after handing it to `ThemeProvider`.

## Consequences

Consumers stop carrying forks of scheme files and get contrast levels and variants on their palette. The
cost is that a new shared scheme must meet the library's contrast bar before it lands, and that automatic
font injection remains an open item rather than something consumers can rely on today.
