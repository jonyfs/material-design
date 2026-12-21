# ToggleButton

```tsx
<ToggleButton icon={<Icon name="favorite" />} onChange={setOn} selected={on}>Save</ToggleButton>
<TonalToggleButton size="s" selected={on} onChange={setOn}>Notify</TonalToggleButton>
<OutlinedToggleButton icon={<Icon name="mic" />} aria-label="Mute" />
```

The selected state changes SHAPE as well as colour — full radius off, medium radius on — so the
state survives greyscale and colour-blindness. That is the reason to use this over a styled button.

Sizes xs/s/m/l/xl, from the same table as Button (height, padding, gap, icon and label role). The large sizes are for a single hero control (a record button, a primary
action on a focused screen), not for rows of buttons.
