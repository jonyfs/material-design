# DataReadout

```tsx
<DataReadout label="Latency" value={12.4} unit="ms" live trend={{direction: 'down', label: '8% vs 1h'}} />
<DataReadout label="Nodes" value={1284} size="lg" accent="tertiary" />
```

Works under any theme scope, not only futurist: **yes** (see [Theme contract](#theme-contract)).

Tabular figures are the reason this exists: without them each digit has its own width, so a ticking
value jitters sideways and stops being readable. That is the failure mode this component prevents.

Use `live` for values that actually change. On a static number it is animation for its own sake.

Trend arrows are glyphs (▲ ▼), never emoji.

## Theme contract

**Outside the futurist theme: yes.** Reads colour roles only. The monospace face is the theme's `typeface.mono`.

Value, label, unit and trend take their colours from `primary`, `secondary`, `tertiary`, `error` and `onSurfaceVariant`. Measured under three non-futurist themes, light and dark, standard and high contrast: all text is legible and tabular figures hold. Computed over the whole catalogue, the four accents and `onSurfaceVariant` reach 4.5:1 on `surface` in all 202 palette and mode pairs. Inside a `ChamferPanel` the `primary` value falls under 4.5:1 on `surfaceContainer` in 3 pairs: citron light (4.14), ensign light (4.44) and delft light (4.48). On the glass tint (`surfaceContainerHigh`) `primary` falls under 4.5:1 in 4 light pairs: citron 3.92, ensign 4.23, delft 4.25 and cardinal 4.45.

| Token or dependency | Used for | Fallback outside futurist | Effect when absent |
| --- | --- | --- | --- |
| `colors[accent]` (`primary`, `secondary`, `tertiary`, `error`) | Value colour | `colors.primary` when the accent role is missing | Value renders in `primary` |
| `colors.onSurfaceVariant` | Label and unit | None needed: every palette defines it | Label and unit lose their colour and inherit the platform default |
| `colors.tertiary` and `colors.error` | Trend up and trend down | None needed | The trend line loses its colour |
| `typeface.mono` | Monospace face | On web the shipped name resolves to `'Google Sans Mono', 'Roboto Mono', ui-monospace, monospace`; on native it adds nothing and `Menlo` (iOS) or `monospace` is used; a face of your own is followed by `ui-monospace, monospace` on web | `ui-monospace, monospace` on web, `Menlo` or `monospace` on native |
| `fontVariant: tabular-nums` | Stable digit width | Theme independent | Digits jitter when the value changes |

Not read: No `data-theme`, no CSS variable, no glow.

See also the [overview of all six components](../futurist-theme-contract.md), where the method and the findings are written down.
