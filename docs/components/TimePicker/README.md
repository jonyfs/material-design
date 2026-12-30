# TimePicker

```tsx
<TimePicker hour={9} minute={30} period="AM" onChange={setTime} />
<TimePicker mode="input" />
<TimePicker hourCycle="h23" hour={21} minute={15} onConfirm={setTime} />
```

`hourCycle="h23"` is the 24-hour clock: hours run 0 to 23, the AM/PM toggle is gone and the hour dial has
two rings, 00 to 11 outside and 12 to 23 inside. The reported `hour` is already 0 to 23, so do not add 12
when `period` is `PM`.

The words are English by default. Pass `labels` to translate them; `unitButton` and `dialNumber` are
functions so a language can order the words its own way.

The dial is the expressive form: the selected unit is a large emphasized numeral in a tonal chip,
and switching between hour and minute morphs the chip shape rather than swapping panels.

Offer `mode="input"` whenever a precise time is likely typed rather than dialled — a scheduled
send, a duration. The dial is for choosing, the input for knowing.
