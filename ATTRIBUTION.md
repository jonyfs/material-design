# Attribution

This design system is an original recreation. Nothing here is a copy of a third-party codebase, but
several inputs are external and each one is named below with its licence and its exact role.

## Upstream reference — Material Web

**`material-components/material-web`** (Google, Apache-2.0), branch `main`, Material 3 token set
**v0.192**.

Design tokens (colour, typescale, shape, elevation, motion, state) were read from that repository's
`tokens/versions/v0_192/*.scss` and re-expressed as CSS custom properties in `tokens/`. Component
geometry was read from the `*/internal/_*.scss` partials and re-implemented; no source file was
copied. `github.md` records the sync commit and a per-file screen map of what was built from what.

Material Design itself is Google's design language. This project implements it; it is not affiliated
with or endorsed by Google.

## Fonts

| Font | Licence | Status in this repository |
| --- | --- | --- |
| **Material Symbols Outlined** | Apache-2.0 | Loaded from Google Fonts at runtime. Free to use and redistribute. |
| **Roboto** | Apache-2.0 | Loaded from Google Fonts at runtime. The actual body/display face in any clean checkout. |
| **Google Sans / Google Sans Mono** | **Proprietary — Google only** | **NOT redistributed.** See below. |

**Google Sans is not licensed for third-party redistribution.** The two `.woff2` binaries are
`.gitignore`d for that reason, and this repository is public. The `@font-face` rules in
`tokens/typography.css` are kept deliberately: they resolve to nothing in a clean checkout and the
declared stack falls through to `Roboto, system-ui, sans-serif`, which is what renders. If you have
a licence to the faces, drop the files back into `assets/fonts/` and the rules pick them up with no
other change.

To replace the brand face entirely, edit `--md-ref-typeface-brand` and `--md-ref-typeface-plain` in
`tokens/typography.css`. Nothing else references the family names.

## Provider marks on the sign-in template

`templates/auth-login/` renders each OAuth provider's own glyph, fetched at runtime from
[Simple Icons](https://simpleicons.org) (CC0-1.0 for the collection; **each mark remains the
trademark of its owner**).

Every provider publishes its mark expecting exactly this use, and each has its own brand rules —
Google's require the four-colour G lockup, for instance. A consuming app should ship the provider's
official asset locally rather than hitting a CDN on an auth screen, and must follow that provider's
guidelines. The template's logic class documents this inline.

Brand hex values (`#4285f4`, `#1877f2`, `#5865f2`, `#24292f`) are stated as literals on purpose and
must not be tokenised: they are facts about each provider, and theming them would destroy the only
property that makes the button identifiable.

## Palette catalogue

The 101 palettes in `tokens/themes.json` are M3 schemes derived from seed colours using the
tonal-spot recipe. **Names, hue labels and groups are invented** and describe each palette's own
character — no external brand is named, referenced or implied anywhere in the catalogue. The seed hex
is retained because it is what makes a scheme reproducible.

The `futurist` layer (`tokens/futurist.css`) is hand-authored on absolute black rather than derived,
and is a design layer rather than a palette choice — it carries a `layer` field in `themes.json` and
is filtered out of palette pickers.

## Generated files

`_ds_bundle.js`, `_ds_manifest.json`, `_adherence.oxlintrc.json` and `support.js` are build output
and are `.gitignore`d.

Six files are **derived from `tokens/themes.json`** and must be regenerated rather than edited:
`tokens/themes.css`, `tokens/themes.js`, `tokens/contrast-high.css`,
`native/theme/themes.js`, `native/theme/theme-schemes.js`, `native/theme/schemes/*.js`, plus the
tiles in `guidelines/themes-catalog.card.html`.

That fan-out is the main drift risk in this repository: the metadata comments in `themes.css` are
keyed by **seed**, not by slug, so an edit that renames slugs cannot reach them and reports success
anyway. If you add CI, a generate-and-diff check on these six is the highest-value gate.

## Screen examples

The layouts in `src/screens/` derive from the screen templates of the Claude Design artifact for this design system, rewritten for React Native. See `docs/screens.md`.

## PWA icons

The app icons in `.storybook/public/icons/` are original work for this repository, drawn from scratch in SVG with the Material 3 baseline colours (Apache-2.0). They are not the Material Design brand mark.
