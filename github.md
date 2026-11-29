repo: material-components/material-web
branch: main

## Last sync

date: 2026-08-15T14:12:00Z

### Updated in this project

- Imported Material 3 v0.192 tokens (color, typescale, shape, elevation, motion, state) as CSS custom properties.
- Copied the catalog's Google Sans / Google Sans Mono webfonts, favicon, and the Material Design mark.
- Built 25 React component recreations across core, buttons, forms, navigation, and collections.
- Recreated the Material Web catalog doc site as a UI kit.
- Added 101 palette themes derived from seed colours (not from this repo). Names, hue labels and groups are invented; no external brand is named or implied.

## Screen map

| Project screen | Built from |
| --- | --- |
| `tokens/*.css` | `tokens/versions/v0_192/_md-{ref-palette,ref-typeface,sys-color,sys-typescale,sys-shape,sys-elevation,sys-motion,sys-state}.scss`, `tokens/_md-comp-*.scss` |
| `components/material.css` | `button/internal/_shared.scss`, `chips/internal/_shared.scss`, `elevation/internal/_elevation.scss`, `tokens/versions/v0_192/_md-comp-*.scss` |
| `components/**` | `all.ts` inventory, `docs/components/button.md` |
| `ui_kits/catalog/*` | `catalog/site/css/{global,md-layout}.css`, `catalog/site/_includes/default.html`, `catalog/site/index.html`, `catalog/src/components/{top-app-bar,nav-drawer,catalog-component-header}.ts`, `catalog/src/svg/material-design-logo.ts` |
| `assets/*` | `catalog/site/fonts/google-sans/*`, `catalog/site/images/favicon.svg` |
| `tokens/themes.css`, `ui_kits/themes/*` | not from this repo — generated from `uploads/README.md` (brand seed catalogue) using the M3 tonal-spot recipe |
