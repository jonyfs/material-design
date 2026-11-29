# ColorSwatchPicker

```tsx
<ColorSwatchPicker label="Event colour" value={c} onChange={setC} swatches={[
  {value: '#865300', name: 'Brass'}, {value: '#1b3f8f', name: 'Navy'}, {value: '#b3231f', name: 'Red'},
]} />
```

Curated swatches, not a hue wheel: a free picker is 16 million ways to make unreadable text. Every swatch needs a `name` — a hex value isn't something a screen reader user can choose between.

If the colour seeds a whole theme, pass it through `schemeFromSeed` and let M3 derive legible roles.
