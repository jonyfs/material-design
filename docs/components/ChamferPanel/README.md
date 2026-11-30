# ChamferPanel

```tsx
<ChamferPanel edge><strong>SYSTEM ACTIVE</strong></ChamferPanel>
<ChamferPanel corners="all" size="lg">…</ChamferPanel>
```

Works under any theme scope, not only futurist: **yes** (see [Theme contract](#theme-contract)).

`corners="diagonal"` (default) cuts two corners and stays close to the Material silhouette.
`corners="all"` cuts four and reads considerably more aggressive — use it for one framing element
per screen, not for every panel.

The bevel is an SVG polygon drawn at the panel's measured size, so `edge` is a real 1px stroke in
the `primary` role that follows the cut corners. A `box-shadow` will not follow the bevel; put glow
on a wrapper instead.

## Theme contract

**Outside the futurist theme: yes.** Reads two roles that every theme defines. The fill is tonal, so use `edge` to outline it.

Draws an SVG bevel filled with `surfaceContainer`, optionally stroked with `primary`. Both roles exist in all 101 palettes in both modes, and nothing else is read. Measured under baseline, saffron and obsidian, light and dark, at standard and high contrast, and under the vibrant variant: the polygon, the cut corners and the 1px stroke render, and the console stays clean. The fill is about 1.1:1 against the surface in every theme, futurist included (`#0b1015` on `#000`), so without `edge` the panel is read by its cut corners and its content, not by a visible fill.

| Token or dependency | Used for | Fallback outside futurist | Effect when absent |
| --- | --- | --- | --- |
| `colors.surfaceContainer` | Fill of the bevel polygon | None needed: every palette and mode defines it | No fill: the panel is invisible and only the children show |
| `colors.primary` | Stroke of the bevel when `edge` is set | None needed: every palette defines it | No stroke colour: `edge` draws nothing |
| `onLayout` + `react-native-svg` (`src/svg`) | Draws the polygon at the measured size | Theme independent | Nothing is drawn until the first layout pass, so the first frame has no fill |
| Children text colour | Legibility of the content | The caller sets it: use `colors.onSurface` | Text over `surfaceContainer` is 4.5:1 or better in all 202 palette and mode pairs |

Not read: No `data-theme`, no CSS variable, no glow, no blur.

See also the [overview of all six components](../futurist-theme-contract.md), where the method and the findings are written down.
