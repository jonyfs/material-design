# NeonCard

```tsx
<NeonCard accent="primary"><DataReadout label="Throughput" value={842} unit="Gb/s" /></NeonCard>
<NeonCard accent="tertiary" alt interactive onPress={open}>…</NeonCard>
```

Requires the `[data-theme="futurist"]` scope.

The glow takes the card's own accent, which is what makes it read as emitted light rather than as a
coloured drop shadow. Pressing an interactive card swaps the diagonal — shape as state, pushed past
what the baseline shape scale allows.

**Never glow text.** Glow the container and let the text sit on it. A glowing headline is
illegible at any size.

Alternate `alt` across a grid so the diagonals do not all run the same way; a grid of identical
asymmetric cards reads as a rendering error.
