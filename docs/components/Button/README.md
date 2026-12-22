# Button

**Touch target.** xs (32dp) and s (40dp) keep their drawn height, but the pressable reaches 48dp:
`hitSlop` on device, and an invisible `TouchTarget` child on the web (react-native-web ignores
`hitSlop`). The reach is vertical only (8dp for xs, 4dp for s), so a row of buttons never steals
presses from its neighbours; in a column, leave at least 8dp between xs buttons.

```tsx
<Button onPress={save}>Save</Button>
<Button variant="tonal" icon={<Icon name="add" size={18} />}>New</Button>
<Button variant="text" size="xs">Cancel</Button>
<Button variant="outlined" disabled>Unavailable</Button>
```

One filled button per view. Emphasis is comparative — two filled buttons side by side means neither
is primary.

**Do not encode meaning in hover.** `hovered` only fires under react-native-web; on device it never
does, so anything that only appears on hover is invisible to a phone user. Emphasis has to survive on
the pressed state alone.

Labels take a whole type-scale role from the theme: `labelLarge` for xs and s, `titleMedium` for m,
`headlineSmall` for l and `headlineLarge` for xl. A label that does not fit wraps and the button grows.

**Shape.** `shape="square"` swaps the pill for the M3 square corner. Either one tightens on a fast spring while
the button is pressed, and jumps there under reduced motion.

| Size | Square | Pressed |
| --- | --- | --- |
| xs, s | 12dp | 8dp |
| m | 16dp | 12dp |
| l, xl | 28dp | 16dp |

A corner radius in `style` wins and does not move; with all four set there is no morph.

Sizes `l` and `xl` are for one hero control on a focused screen — a record button, a single primary
action. In a row they read as a rendering error.

Give an icon-only button an `accessibilityLabel`. Without a label RN announces nothing at all, which
is worse than the web case where the glyph text is sometimes read.

**Do not add `overflow: 'hidden'` in `style`.** On iOS it cancels `shadow*` on the same View, so the
elevated variant loses its elevation. The state layer carries its own radius precisely so no clipping
is needed.

Pass an Icon without `size` or `color` and the button sets both to match its own size and variant —
RN has no colour inheritance, so an untinted Icon inside a filled button would keep its default
`onSurfaceVariant` against the primary container.
