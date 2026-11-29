# List

```tsx
<List>
  <ListItem headline="Wi-Fi" supporting="Studio network" leading={<Icon name="wifi" />} onPress={open} />
  <ListItem headline="Version" supporting="4.2.1" leading={<Icon name="info" />} />
</List>
```

A row gets `onPress` only when tapping it does something — a row without it is a plain View with no
state layer, because a static row that looks tappable is a lie. Supporting text clamps at two lines
with `numberOfLines`; RN has no `text-overflow: ellipsis`, so a long string truncates rather than
overflowing the row.

For a settings-style grouped list where each row is its own card, the Expressive `SegmentedList` is
the better fit; `List` is the continuous collection.
