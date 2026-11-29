# Divider

```tsx
<Divider />
<Divider variant="inset" />
<Divider vertical style={{marginHorizontal: 8}} />
```

Use `alignSelf: 'stretch'` semantics — the divider already does — rather than `width: '100%'`. In a
padded RN container a percentage width measures the padding box and overflows; this is the same
defect the web divider had with `margin` on a full-width box.

A divider separates groups. Between every row of a list it becomes noise: prefer spacing, and reach
for a divider only where the grouping is not otherwise legible.
