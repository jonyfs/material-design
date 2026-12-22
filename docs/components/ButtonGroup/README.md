A row of buttons that belong together: 8dp apart, or with `connected` one control with a 2dp gap.

```tsx
<ButtonGroup connected size="m">
  {SORTS.map((s) => <Button key={s} variant={s === sort ? 'filled' : 'tonal'} onPress={() => setSort(s)}>{s}</Button>)}
</ButtonGroup>
```

Connected, the outer corners take the full radius and the inner ones the small radius. A press tightens the inner corners to 4dp, and a selected `ToggleButton` is full on every side. The corners follow the reading direction. A row that does not fit wraps, and each line gets its own full ends.

`size` reaches every `Button` and `ToggleButton` that names none. Null children, arrays and fragments are fine. Any other child, an `IconButton` for example, keeps its own size and corners.

The group holds no selection: set `variant` or `selected` on the buttons yourself.
