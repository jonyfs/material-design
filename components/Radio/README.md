# Radio

```tsx
{options.map((o) => (
  <Radio key={o.id} selected={value === o.id} onSelect={() => setValue(o.id)} accessibilityLabel={o.label} />
))}
```

A radio takes `selected` and `onSelect`, not a toggle — a radio that turns itself off is a checkbox,
and conflating them is a common M3 porting error. Deselection happens by selecting a sibling.

Radios are for 2–5 mutually exclusive options all worth showing at once. More than that wants a
Select; a yes/no wants a Switch.
