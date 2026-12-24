# Chip

```tsx
<ChipSet>
  <Chip variant="filter" label="Studio" selected={f.studio} onPress={() => toggle('studio')} />
  <Chip variant="input" label="aline@studio.com" onClose={remove} />
  <Chip variant="assist" label="Turn on" icon="bolt" onPress={run} />
</ChipSet>
```

A filter chip shows a leading check when selected and drops any leading icon to make room — the M3
rule. An input chip's close affordance is its own nested Pressable, which is legal in RN and wins the
touch, so the close target and the chip body report separately.

Wrap chips in `ChipSet` for the wrapping row with correct gaps; a bare row of chips will not wrap and
overflows on a narrow screen.

## Icon and elevation

`icon` is a Material Symbols name or your own element. An element that sets no `color` or `size` gets
the chip's tint and 18dp. A selected filter chip shows the check instead.

```tsx
<Chip label="Favourite" icon={<Icon name="star" filled />} />
<Chip elevated label="Nearby" icon="near_me" />
```

`elevated` gives an assist, filter or suggestion chip a `surfaceContainerLow` container with a level 1
shadow instead of the outline, for chips that sit over images or busy surfaces. M3 has no elevated
input chip, so the prop does nothing there.

## Touch target

The chip is drawn 32dp tall. Its pressable reaches 4dp above and below (40dp) by default, the most
that never overlaps the row above or below in a `ChipSet` with its 8dp gap. For the full 48dp, give
the set `rowGap={16}` and each chip `touchSlop={8}`.

## Localisation

The only built-in words are the input chip's remove button, named `Remove <label>` unless you pass
`removeLabel` (a string, or a function of the label, for example `(l) => `Drop ${l}``). `label` is
always yours.
