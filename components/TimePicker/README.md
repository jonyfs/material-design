# TimePicker

```tsx
<TimePicker hour={9} minute={30} period="AM" onChange={setTime} />
<TimePicker mode="input" />
```

The dial is the expressive form: the selected unit is a large emphasized numeral in a tonal chip,
and switching between hour and minute morphs the chip shape rather than swapping panels.

Offer `mode="input"` whenever a precise time is likely typed rather than dialled — a scheduled
send, a duration. The dial is for choosing, the input for knowing.
