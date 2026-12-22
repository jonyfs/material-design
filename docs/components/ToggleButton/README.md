# ToggleButton

```tsx
<ToggleButton icon={<Icon name="favorite" />} onChange={setOn} selected={on}>Save</ToggleButton>
<TonalToggleButton size="s" selected={on} onChange={setOn}>Notify</TonalToggleButton>
<OutlinedToggleButton icon={<Icon name="mic" />} aria-label="Mute" />
```

The selected state changes SHAPE as well as colour — full radius off, the square corner of the size on
(12dp for xs and s, 16dp for m, 28dp for l and xl) — so the state survives greyscale and colour-blindness. That is the reason to use this over a styled button.

`shape="square"` swaps the two: square off, full on. A press tightens the corner as it does on Button, and
reduced motion makes both changes jump.

Sizes xs/s/m/l/xl, from the same table as Button (height, padding, gap, icon and label role). The large sizes are for a single hero control (a record button, a primary
action on a focused screen), not for rows of buttons.
