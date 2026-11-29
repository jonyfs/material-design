---
name: material-native-design
description: Use this skill to generate well-branded React Native interfaces for Material 3 Expressive — production screens or throwaway prototypes and mocks. Contains the token system, 101 palette colour schemes, 171 React Native components, three optional aesthetic layers, and 25 starting templates.
user-invocable: true
---

Read `readme.md` first, then explore. It carries the visual foundations, the content voice, the
iconography rules, and a table of every defect found porting this library from web to React Native —
that table is the fastest way to avoid repeating them.

## What this is

A React Native component library recreating Material 3 Expressive. `native/` holds everything:
the theme layer, and 171 components across core, buttons, forms, navigation, collections, expressive, charts
and futurist. The `.d.ts` beside each component is its contract; the `.prompt.md` beside it says what
the component is for, when to reach for it, and what it will not do.

## Three seams — read these before writing any code

Components never import from `react-native` directly. They import from a seam, and each seam is one
file you replace with one line in a real app:

- `native/rn.jsx` → `export * from 'react-native';`
- `native/svg.jsx` → `export {default as Svg, Path, …} from 'react-native-svg';`
- `native/blur.jsx` → `export {BlurView} from 'expo-blur';`

The core library needs none of those dependencies and runs on Expo and bare RN alike. Only the
expressive shapes and wavy indicators need SVG; only `GlassSurface` needs blur.

## Theming

`<ThemeProvider theme="periwinkle" mode="dark">` wraps the app; `useTheme()` returns colours, shape,
typescale, elevation, motion and state. There is no cascade in React Native — every component reads
the theme and applies values itself, so nothing inherits a colour from its parent.

101 palette schemes ship in `native/theme/`. All 4,406 role pairs clear WCAG AA; the audit is
`tokens/_contrast-report.json`, and re-running it after any theme change is cheap.

## Building something

Start from `templates/` — 25 working starting points: ten phone screens (music player, social feed,
fitness, chat, recipe, weather, podcast, smart home, ride booking, onboarding), ten desktop screens
(finance, project board, email, analytics, CRM, courses, streaming, calendar, news, admin), a
Barbershop sign-in with OAuth providers, plus the four originals — an expressive dashboard, a mobile
app screen, a marketing page and a futurist console. Copy a folder, point `ds-base.js` at the design
system, edit the content.

For visual artifacts, the components render in a browser through the seam's DOM shim, so you can build
and screenshot HTML directly. Judge layout and colour there; do not judge gesture, native behaviour or
icon rendering from a capture.

## Two things that will bite

Icons are a font. Pass `codepoint` rather than `name` for anything that must render on iOS — RN does
not reliably resolve the OpenType ligatures that turn `"home"` into a glyph.

Nothing pins to the viewport. React Native has no `position: fixed`, so a FAB, a snackbar or a bottom
sheet is `position: 'absolute'` inside a screen-filling container, outside any ScrollView, offset by
the safe-area inset.
