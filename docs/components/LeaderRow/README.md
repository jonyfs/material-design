# LeaderRow

```tsx
<LeaderRow label="Cut and finish" value="$32" onPress={book} />
```

**A label, a dotted leader and a trailing value:** a price on a menu board, a figure in a summary. Format `value`
yourself. A long label wraps and the value stays whole, up to 60% of the row. For an icon, supporting text or a control use `ListItem`.

Assistive tech reads the row as one item, "label, value", or `accessibilityLabel` if given. With `onPress` the row is a
button at least 48dp high, and `radius` sets the corners of its state layer and focus ring. `testID`, `aria-*`,
`accessibilityHint` and the other view props go on the row, as on `ListItem`.

On a device the leader is a dotted box clipped to one edge, because React Native draws no dotted line from a single
border. That path is not device-verified.
