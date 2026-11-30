# SegmentedButton

```tsx
<SegmentedButton
  segments={[{key: 'day', label: 'Day'}, {key: 'week', label: 'Week'}, {key: 'month', label: 'Month'}]}
  selected={[view]}
  onChange={([v]) => setView(v)}
/>
<SegmentedButton segments={fmt} selected={active} multiSelect onChange={setActive} />
```

2–5 segments. Beyond five it stops reading as one control and wants Tabs or a Select. The connected
look — one outline, hairlines between, outer corners full and inner square — is computed per index
because RN has no `:first-child` border merging.

Single select always keeps one segment on; `multiSelect` allows none-to-all. A selected segment shows
a check, which is why labels stay short — the check eats horizontal room.

## Accessibility

Single-select is a radio group (`role="radiogroup"`, each segment a `radio` with `aria-checked`) with
roving focus: one Tab stop on the selected segment, arrows move selection and focus together (wrapping),
Home and End jump to the ends. Multi-select is a checkbox group on purpose (`role="group"`, each segment
a `checkbox` with `aria-checked`, each its own Tab stop, Space toggles): several segments can be on at
once, which is what a checkbox set says, and `aria-pressed` is not valid on either role. Give the group
an `accessibilityLabel`; an icon-only segment needs its own.
