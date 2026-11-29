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
