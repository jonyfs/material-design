# VariableHeading

```tsx
<VariableHeading>Quantum network</VariableHeading>
<VariableHeading trigger="scroll">Telemetry</VariableHeading>
<VariableHeading trigger="none" axes={{wght: 700, wdth: 140, slnt: -4}}>Locked</VariableHeading>
```

Needs a genuinely variable face: this ships Roboto Flex. Google Sans and static Roboto have no axes and render at one weight, silently.

On web the axes are set through `font-variation-settings` with a 350ms transition. On native only
`wght` is honoured, snapped to one of the nine weights.

On web a `fontFamily` you write on `style` wins over Roboto Flex, and the heading then has no axes unless your face
has them. The brand face that `useTheme()` puts on a `typescale` entry does not win, so `style={typescale.displaySmall}`
keeps the axes. A copy of an entry that lost its symbol keys (`StyleSheet.flatten` of an array, JSON) counts as written
by you.

Display sizes only. Axis motion on body copy makes text unreadable while it moves.

## Theme contract

**Outside the futurist theme: yes.** Reads `onSurface` and `typeface.brand`. It needs the Roboto Flex font, which is an app asset and not a theme token.

The heading takes its colour from `onSurface`, and on web asks for the family `Roboto Flex` with `font-variation-settings`. Nothing about the weight, width and slant axes comes from the theme. Measured under three non-futurist themes, light and dark: the text is legible and the axes are applied. Whether the axes show depends on the host loading `Roboto Flex`, exactly as inside futurist.

| Token or dependency | Used for | Fallback outside futurist | Effect when absent |
| --- | --- | --- | --- |
| `colors.onSurface` | Heading colour | None needed: every palette defines it | Heading inherits the platform text colour |
| `typeface.brand` | Fallback family after `Roboto Flex` on web | The shipped name resolves to `Roboto, system-ui, sans-serif`; names are quoted and a generic stays last | `sans-serif` |
| Font family `Roboto Flex` (variable, wght, wdth, slnt) | Axis animation on web | The app must load it (Storybook does, see `.storybook/fonts.css`) | Renders at one weight in the fallback font |
| `fontWeight` steps (native) | Snaps to one of nine weights, no `wdth` or `slnt` | Theme independent | Not applicable |

Not read: No `data-theme`, no CSS variable.

See also the [overview of all six components](../futurist-theme-contract.md), where the method and the findings are written down.
