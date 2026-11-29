# SegmentedList

```tsx
<SegmentedList
  items={[{headline: 'Wi-Fi', supporting: 'Connected to Studio', leading: <Icon name="wifi" />}]}
  selectedIndex={0}
  onSelect={setIndex}
/>
<StaticListItem headline="Version" supporting="4.2.1" leading={<Icon name="info" />} />
```

Rows as separate cards, outer corners large and inner corners small. Use it for settings and
grouped choices, where each row is its own object; use the baseline `List` for a continuous
collection.

**Omit `onSelect` when the rows are content, not controls** — that renders them without state
layers or pointer affordance, which is exactly why the non-interactive variants were added upstream.
Never leave rows looking tappable when nothing happens on tap.
