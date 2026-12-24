A row of buttons that belong together: 8dp apart, or with `connected` one control with a 2dp gap.

```tsx
<ButtonGroup connected size="m">
  {SORTS.map((s) => <Button key={s} variant={s === sort ? 'filled' : 'tonal'} onPress={() => setSort(s)}>{s}</Button>)}
</ButtonGroup>
```

Connected, the outer corners take the full radius and the inner ones the small radius. A press tightens the inner corners to 4dp, and a selected `ToggleButton` is full on every side. The corners follow the reading direction. A row that does not fit wraps, and each line gets its own full ends.

`size` reaches every `Button` and `ToggleButton` that names none. Null children, arrays and fragments are fine. Any other child, an `IconButton` for example, keeps its own size and corners.

Without `selectionMode` the group holds no selection: set `variant` or `selected` on the buttons yourself.

`selectionMode="single"` or `"multiple"` makes the `ToggleButton`s that have a `value` one choice. Pass `selected` (an array of values), update it from `onChange`, and name the group with `accessibilityLabel`. `single` is a radio group with one Tab stop, where the arrow keys move and select; `multiple` is a group of checkboxes. The buttons' own `selected` and `onChange` are not read. Each button is a direct child of the group, or the only child of a wrapper.

```jsx
<ButtonGroup connected selectionMode="single" selected={range} onChange={setRange} accessibilityLabel="Range">
  <ToggleButton value="day">Day</ToggleButton>
  <ToggleButton value="week">Week</ToggleButton>
</ButtonGroup>
```
