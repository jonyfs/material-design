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

## Vendoring

Apps can copy components into their own tree instead of installing a package. Copy the seam files
`rn.ts`, `a11y.ts`, `svg.ts`, `blur.tsx` and `webStyle.ts` next to them (peers: `react` `^19.3.0`,
`react-native` `>=0.88.0`, `react-native-svg` `>=15.0.0`). The full contract, strict TypeScript settings and
the CI job that type-checks a copy in a clean project are in [docs/vendoring.md](docs/vendoring.md).
Run it locally with `pnpm check:vendoring`.

## Install as an app (PWA)

The published Storybook can be installed from the browser's install button and works offline for pages you have visited. The service worker runs in production builds only; add `?nosw=1` to a URL to remove it. Details, caching strategy and risks: [docs/pwa.md](docs/pwa.md).

## Fonts

The library does not import or ship any font. Load them in your app:

- Icons: `Icon` and the components that draw glyphs use the family `Material Symbols Outlined` on web (`MaterialSymbolsOutlined` on native). Install `material-symbols` (Apache-2.0) and `import 'material-symbols/outlined.css'`, or link the font from Google Fonts.
- `VariableHeading`: uses the family `Roboto Flex` on web. Install `@fontsource-variable/roboto-flex` (OFL-1.1) and declare a face named `Roboto Flex` that points at its `full-normal` files, as `.storybook/fonts.css` does.

Storybook loads both from `.storybook/fonts.css`, imported by `.storybook/preview.tsx`.

Your own faces: set `typeface` in the theme. `brand` draws the display, headline and title large roles, `plain` the rest of the text. With `ThemeProvider` mounted, override it with `<ThemeContext.Provider value={{...theme, typeface: {...theme.typeface, brand: 'MyFont-Regular'}}}>`, where `theme` is `useTheme()`. On device the name must be the PostScript name of a font linked into the app.

## License and notices

| File | What it is |
| --- | --- |
| [LICENSE](LICENSE) | Apache License 2.0 |
| [NOTICE](NOTICE) | Required attribution for derived material |
| [ATTRIBUTION.md](ATTRIBUTION.md) | Where each input came from and how it was used |
| [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) | Licenses of dependencies, fonts and references |
| [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md) | Contributor Covenant 2.1 (CC BY 4.0) |
| [SECURITY.md](SECURITY.md) | How to report a vulnerability privately |
| [CONTRIBUTING.md](CONTRIBUTING.md) | How to add a component and how reviews work |
| [CITATION.cff](CITATION.cff) | How to cite this project |

Material Design is Google's design language. This project implements it and is not affiliated with or
endorsed by Google. Google Sans is proprietary and is not distributed here; Roboto is the fallback.
