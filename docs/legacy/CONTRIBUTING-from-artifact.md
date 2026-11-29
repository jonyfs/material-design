# Working on this design system

## What is generated

Never hand-edit these — they are build output and `.gitignore`d:

    _ds_bundle.js  _ds_manifest.json  _adherence.oxlintrc.json  support.js

And never hand-edit these — they are **derived from `tokens/themes.json`**:

    tokens/themes.css                       tokens/contrast-high.css
    tokens/themes.js                        native/theme/themes.js
    native/theme/theme-schemes.js           native/theme/schemes/*.js
    guidelines/themes-catalog.card.html     (the tile list only)

Adding or renaming a palette means editing `themes.json` and regenerating all seven. Doing it by hand
has failed four separate times in this project's history, because the metadata comments in
`themes.css` are keyed by **seed hex** and not by slug: a rename pass that swaps quoted slugs cannot
reach them, and its "file changed" log line reports success because the selectors did change. If you
add one CI check, make it generate-and-diff over that list.

## Layout of the repository

    tokens/          CSS custom properties: colour, typescale, shape, elevation, motion, state,
                     101 palettes, 3 contrast levels, the futurist layer, 20 future designs
    components/      material.css — the vanilla CSS component layer
    native/          React components against the RN→web shim in native/rn.jsx
      components/    one directory per family: <Name>.tsx + <Name>.d.ts + <Name>.prompt.md
      theme/         ThemeProvider, scheme data, per-palette scheme modules
    guidelines/      reference cards: colour, elevation, motion, shape, spacing, states, themes
    examples/        one titled block per component, four pages, 61 components
    templates/       25 starting screens as Design Components (.dc.html)
    ui_kits/         full-app demos: catalog site, native catalog, palette gallery

## Conventions the codebase holds to

**Everything is in English.** Names, hue labels, card titles, component docs, code comments, template
UI copy. A design system is read by consumers who may not share a language with whoever wrote it. An
accent-based grep is a spelling test and not a language test — `Compartilhar`, `ativo`, `folha` all
pass it. Enumerate each user-facing string channel instead: `accessibilityLabel=`, `placeholder=`,
`title=`, and bare JSX text nodes.

**A `numberOfLines={1}` clamp belongs only on a box that can compress.** The clamp compiles to
`text-overflow: ellipsis`, and on a content-sized box flex settles the width at exactly max-content —
slack is zero by construction, so any engine whose font metrics differ by a sub-pixel amount
truncates text that fits. Chart axis labels with an explicit `width` keep the clamp because
truncating them is the intent. Control labels that are one or two words by contract must not have it;
seven were removed for that reason.

**Measure, do not read.** `scrollWidth > clientWidth` reports clean on every one of the truncation
defects above. The measurement that works is box width minus **ranged** text width
(`Range.getBoundingClientRect()`), because `textAlign` moves glyphs inside a box whose rect never
changes.

**The `@dsCard` grid is a rasterized surface.** A layout that holds only because there is slack is a
latent defect: three separate regressions here measured clean in the live DOM and broke under the
rasterizer's intrinsic-width calculation. Content-sized flex items get `flex-shrink: 0`.

**Declared card viewports are measured, not estimated.** Every `viewport="WxH"` should match the real
content height; several were off by hundreds of pixels when first written.

## Contrast

`tokens/_contrast-report.json` holds an audit of 23 role pairs across all theme scopes. Re-run it
after any palette change. The `futurist` scope sits outside that run — it is hand-authored on
absolute black rather than generated off a tonal ramp — and carries its own three contrast levels in
`tokens/futurist.css`.
