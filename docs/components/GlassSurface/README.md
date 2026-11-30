# GlassSurface

```tsx
<GlassSurface float><h3>Network</h3><p>Quantum link stable.</p></GlassSurface>
<GlassSurface prism layer={1}>…</GlassSurface>
<GlassSurface layer={2}>…</GlassSurface>
```

Works under any theme scope, not only futurist: **yes** (see [Theme contract](#theme-contract)).

**Only over a dark, busy backdrop.** Glass over a flat colour looks like a mistake — there is
nothing to refract. Over a gradient, an image, or a glowing element it does the job.

The tint opacity has a floor (see `glass.js`): it never drops below the value at which `onSurface`
keeps 4.5:1 over the worst backdrop, pure black or pure white. If you override the tint, keep a floor.

Stack at most three layers. Beyond that the blur compounds and the deepest panel turns to mud.

## Theme contract

**Outside the futurist theme: yes.** Blur, tint and edge render under every theme. It needs hex or rgb colours and something behind it to blur.

The blur layer is a `backdrop-filter` that does not depend on the theme, the tint is `surfaceContainerHigh`, and the contrast floor in `glass.js` is computed from `onSurface` and the tint. Measured under baseline, saffron and obsidian, light and dark: `backdrop-filter: blur(10px) saturate(1.5)` is present at `intensity` 40, the tint sits at 0.72 or 0.73 opacity, and the label keeps at least 4.5:1 over the worst stripe of the story backdrop. Across the catalogue the tint opacity at `intensity` 100 is 0.57 to 0.73 (0.64 in futurist), so the panel is never more transparent than that. The hairline `outlineVariant` is 1.6 to 2.0:1 against the surface in every theme, futurist included: decorative, not a boundary.

| Token or dependency | Used for | Fallback outside futurist | Effect when absent |
| --- | --- | --- | --- |
| `colors.surfaceContainerHigh` | Tint layer above the blur | None needed: every palette defines it | No tint: the blur shows but the label has no guaranteed contrast |
| `colors.onSurface` + the tint | Input of the contrast floor (`glassLayers`) | A colour that is not hex, `rgb()` or a basic name makes the floor 1: the tint is fully opaque and the blur is invisible | Opaque tint: legible, no glass look |
| `colors.outlineVariant` or `colors.primary` (`prism`) | Edge hairline | None needed. `primary` on the tint (`surfaceContainerHigh`) is under 4.5:1 in 4 light pairs: citron 3.92, ensign 4.23, delft 4.25, cardinal 4.45; it matters only if you put `primary` text on the glass | No visible edge |
| `elevation.level3` | Shadow when `float` is set | Black shadow from the token, in every theme | No lift; on a dark surface a black shadow is nearly invisible |
| `BlurView` seam (`src/blur`) | `backdrop-filter` on web | On native the default seam is a plain translucent view: no real blur until you swap in a native blur library | Tint only |
| A busy backdrop behind the panel | Gives the blur something to blur | Supplied by the app | Over a flat colour the glass looks like a plain card |

Not read: No `data-theme`, no CSS variable. The `tint="dark"` prop passed to `BlurView` is hard-coded and ignored on web; it is untested on native under a light theme.

See also the [overview of all six components](../futurist-theme-contract.md), where the method and the findings are written down.
