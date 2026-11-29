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
