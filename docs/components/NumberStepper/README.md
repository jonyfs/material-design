# NumberStepper

```tsx
<NumberStepper label="Guests" value={n} onChange={setN} min={1} max={8} />
```

The middle is a real input — typing 12 beats twelve taps. Values are clamped on blur, not per keystroke, so clearing "10" to type "8" doesn't snap to `min` halfway.

For values over ~20, or decimals, use a `TextField` with `keyboardType="numeric"` instead.

The field is a `spinbutton` with its limits and value. `suffix` is part of the spoken value ("4 pax"), so pass the unit there and not only in the label.
