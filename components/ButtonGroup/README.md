A row of connected buttons that reads as one control — use instead of loose checkboxes or radios when the options are short and mutually comparable.

```tsx
<ButtonGroup items={['Day', 'Week', 'Month']} selected={[1]} onChange={setSel} />
<ButtonGroup multiselect connected items={[{label: 'Bold', icon: <Icon name="format_bold" />}]} selected={sel} onChange={setSel} />
```

40dp tall. Outer corners take the full radius, inner corners the small radius; pressing an item squares it off on a fast spatial spring. Selected items fill with primary at the medium radius — that shape change is the selection cue, not just the color.
