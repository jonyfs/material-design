# NeonCard

```tsx
<NeonCard accent="primary"><DataReadout label="Throughput" value={842} unit="Gb/s" /></NeonCard>
<NeonCard accent="tertiary" alt interactive onPress={open}>…</NeonCard>
```

Works under any theme scope, not only futurist: **partially** (see [Theme contract](#theme-contract)).

The glow takes the card's own accent, which is what makes it read as emitted light rather than as a
coloured drop shadow. Pressing an interactive card swaps the diagonal — shape as state, pushed past
what the baseline shape scale allows.

**Never glow text.** Glow the container and let the text sit on it. A glowing headline is
illegible at any size.

Alternate `alt` across a grid so the diagonals do not all run the same way; a grid of identical
asymmetric cards reads as a rendering error.

## Theme contract

**Outside the futurist theme: partially.** Fill, border and text are fine under any theme. The glow reads as emitted light only on a dark surface.

The card paints `surfaceContainerLow`, borders and glows in the accent role, and never touches the text colour. Measured under baseline, saffron and obsidian, light and dark, standard and high contrast: the box shadow `0 0 16px` at 0.55 opacity in the accent colour is present in every case and the card is legible. In dark mode it reads as light being emitted. In light mode the same shadow reads as a soft coloured drop shadow, because a light-on-light halo has nothing to glow against. The fill is only 1.05 to 1.09:1 against the surface in every theme (1.06 in futurist), so the border carries the shape. The three accents keep 4.5:1 on `surfaceContainerLow` in every pair but one: `primary` in citron light, 4.37:1.

| Token or dependency | Used for | Fallback outside futurist | Effect when absent |
| --- | --- | --- | --- |
| `colors[accent]` (`primary`, `secondary`, `tertiary`) | Border and shadow colour | `colors.primary` when the accent role is missing | Border and glow fall back to `primary` |
| `colors.surfaceContainerLow` | Card fill | None needed: every palette defines it | No fill: the card is transparent |
| Dark surface behind the card | Makes the shadow read as light | Supplied by the app | Light surface: the glow reads as a coloured drop shadow |
| `shadowColor`, `shadowOpacity`, `shadowRadius` (RN) | The glow itself | On web: `box-shadow`. iOS: native shadow. Android: unverified here. React Native documents `elevation` as a fixed dark shadow and `shadowColor` as honoured only on newer API levels, and shadow opacity and radius are not applied by `elevation`, so the glow may not appear | No glow, the border remains |
| Children text colour | Legibility of the content | The caller sets it: use `colors.onSurface` | Text over `surfaceContainerLow` is 4.5:1 or better in all 202 palette and mode pairs |

Not read: No `data-theme`, no CSS variable, no blur.

See also the [overview of all six components](../futurist-theme-contract.md), where the method and the findings are written down.
