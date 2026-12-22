# List

```tsx
<List>
  <ListItem headline="Wi-Fi" supporting="Studio network" leading={<Icon name="wifi" />} onPress={open} />
  <ListItem headline="Version" supporting="4.2.1" leading={<Icon name="info" />} />
</List>
```

A row gets `onPress` only when tapping it does something — a row without it is a plain View with no
state layer, because a static row that looks tappable is a lie. Supporting text clamps at three lines
with `numberOfLines`; RN has no `text-overflow: ellipsis`, so a long string truncates rather than
overflowing the row.

`overline` adds a short category or status above the headline. The leading and trailing slots sit centred beside one or
two lines of text and at the top beside more.

`selected` marks the chosen row. Pass it to every row that can be chosen, `false` included: a pressable row is then
announced as pressed or not pressed, a static one as current. Sighted people get only a faint fill, so add a mark such
as a trailing check. `disabled` fades the text and the slots and turns `onPress` off; a slot that is disabled itself,
such as a `Switch`, keeps its own tones.

For a settings-style grouped list where each row is its own card, the Expressive `SegmentedList` is
the better fit; `List` is the continuous collection.
