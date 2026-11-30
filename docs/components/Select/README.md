# Select

```tsx
<Select
  label="Country"
  value={country}
  options={[{label: 'Brazil', value: 'br'}, {label: 'Portugal', value: 'pt'}]}
  onChange={setCountry}
/>
```

The field looks like a TextField; tapping it opens the menu. The menu renders inline below the field,
because RN has no portal in the base library — so if the Select sits inside a container with
`overflow: 'hidden'`, the menu is clipped. For that case, use a Modal-backed menu in your app.

For 2–5 options that all fit on screen, radios are more scannable. Select earns its place at six or
more.

## Localisation

The only built-in word is the empty-state text, `placeholder` (default `Select`). Pass your own
translation; `label`, `supporting` and `errorText` are always yours.
