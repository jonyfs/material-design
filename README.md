# Material Design 3 Expressive for React Native

A Material Design 3 (Expressive) component library for React Native with a browsable Storybook.
Every component, 101 color themes, light and dark modes and three contrast levels are explorable in
the browser, and the same code targets Android and iOS.

**Storybook:** https://jonyfs.github.io/material-design/

## Status

Early work in progress. The source was imported from a Claude Design System artifact and is being
refactored into a TypeScript package. Not yet published to npm.

## Develop

```bash
pnpm install
pnpm storybook        # dev server on http://localhost:6006
pnpm build-storybook  # static build in storybook-static/
pnpm typecheck
pnpm test
```

Requires Node 24 or newer and pnpm.

## Layout

| Path | Contents |
| --- | --- |
| `src/theme` | ThemeProvider, tokens, dynamic color, contrast, 101 color schemes |
| `src/components` | Components by category (buttons, forms, navigation, collections, expressive, charts, futurist, sheets) |
| `src/rn.ts`, `src/svg.ts`, `src/blur.tsx` | Platform seams: React Native, react-native-svg, blur |
| `docs/` | Reference notes, component contracts, research |
| `.storybook/` | Storybook config with theme, mode and contrast toolbar |

## Attribution and licenses

Apache-2.0. See [ATTRIBUTION.md](ATTRIBUTION.md). Material Design is Google's design language; this
project implements it and is not affiliated with or endorsed by Google. Google Sans is proprietary
and is not distributed here; Roboto is the fallback.
