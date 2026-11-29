# Material Design 3 — design system

An original Material Design 3 implementation: tokens, a vanilla CSS component layer, 168 React
components, 101 palettes with three contrast levels, a 60-type chart family, 25 starting screens, and
reference cards for colour, elevation, motion, shape, spacing and state.

The full documentation — inventory, decisions, and a table of every defect found and what caused it —
is in **[docs/readme.md](docs/readme.md)**.

| | |
| --- | --- |
| Attribution and licences | [ATTRIBUTION.md](ATTRIBUTION.md) |
| Working on it | [CONTRIBUTING.md](CONTRIBUTING.md) |
| Upstream provenance | [github.md](github.md) |

## External references

Three things here come from outside, and each is stated precisely in
[ATTRIBUTION.md](ATTRIBUTION.md):

- **Material 3 tokens v0.192**, read from `material-components/material-web` (Apache-2.0) and
  re-expressed as CSS custom properties. No source file was copied; `github.md` carries the per-file
  screen map.
- **Fonts.** Material Symbols and Roboto load from Google Fonts and are Apache-2.0. **Google Sans is
  proprietary and is not redistributed** — the binaries are `.gitignore`d and the type stack falls
  back to Roboto, which is what renders in a clean checkout.
- **OAuth provider marks** on the sign-in template are each provider's own trademark, fetched at
  runtime from Simple Icons. A production app should ship the official asset locally and follow that
  provider's brand rules.

The 101 palette names are invented and describe each palette's own character. No external brand is
named, referenced or implied in the catalogue.

Material Design is Google's design language. This project implements it and is not affiliated with or
endorsed by Google.

## Using the tokens

- Paint with roles, never tones: fills from `md-sys-color-primary`, `-secondary`, `-tertiary` and their `-container`s; text on a fill is its `on-` pair (`md-sys-color-on-primary` on `md-sys-color-primary`). The `md-ref-palette-*` tones are the source the roles resolve from.
- Pages sit on `md-sys-color-surface`; stack content on `md-sys-color-surface-container-lowest` … `-highest`. Body text is `md-sys-color-on-surface`, secondary text `md-sys-color-on-surface-variant`.
- Meaningful borders use `md-sys-color-outline`; `md-sys-color-outline-variant` is for decorative dividers only.
- Errors use `md-sys-color-error` / `md-sys-color-error-container` with a word or icon beside the colour.
- Set type with the `.md-typescale-*` classes; keep the `-emphasized` cuts for the one or two strings that carry a screen.
- Space in `md-sys-spacing-*` steps on the 8dp `md-sys-grid-base`; round corners with `md-sys-shape-corner-*`; lift with `md-sys-elevation-shadow-level*`.
- State layers are the on-colour at `md-sys-state-*-opacity` over the container, never a recoloured container.
- Themes: `light` and `dark` are the baseline. The 101 named palettes and their contrast levels switch with `data-theme="<name>"` / `"<name>-dark"` (see `tokens/themes.css`).
- Components are React 18 exports on `window.MaterialDesign_910b13` (`components/bundle.js`); each one's props and usage are in `components/<Name>/`.
- `assets/material-design-logo.svg` and `assets/favicon.svg` are the catalogue's own marks; icons are Material Symbols Outlined from Google Fonts.
