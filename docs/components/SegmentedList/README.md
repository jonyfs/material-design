# SegmentedList

```tsx
<SegmentedList
  items={[{headline: 'Wi-Fi', supporting: 'Connected to Studio', leading: <Icon name="wifi" />}]}
  selectedIndex={0}
  onSelect={setIndex}
  accessibilityLabel="Connection"
/>
<StaticListItem headline="Version" supporting="4.2.1" leading={<Icon name="info" />} />
```

Rows as separate cards, outer corners large and inner corners small. Use it for settings and
grouped choices, where each row is its own object; use the baseline `List` for a continuous
collection.

**Omit `onSelect` when the rows are content, not controls** — that renders them without state
layers or pointer affordance, which is exactly why the non-interactive variants were added upstream.
Never leave rows looking tappable when nothing happens on tap.

## Modes and accessibility

The props you pass decide what assistive technology hears:

| Props | Mode | Semantics |
| --- | --- | --- |
| `onSelect` and `selectedIndex` | Single choice | `radiogroup` of `radio` rows with `aria-checked`, like `SegmentedButton`. One Tab stop on the checked row; arrow keys (up/down and left/right) move focus and selection, Home/End jump to the ends, Space selects. |
| `onSelect` only | Action rows | `group` of plain buttons, no checked state, no roving focus. |
| neither | Static content | `list` of `listitem` rows. |

- A single-choice list must have an `accessibilityLabel`, or the radiogroup is announced with no name.
- A navigation list (each row opens a screen) must **not** pass `selectedIndex`: as a radiogroup, an arrow
  key would select the next row and fire `onSelect`, opening a screen.
