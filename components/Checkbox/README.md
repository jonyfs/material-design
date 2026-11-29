# Checkbox

```tsx
<Checkbox checked={agreed} onChange={setAgreed} accessibilityLabel="Accept terms" />
<Checkbox indeterminate onChange={selectAll} accessibilityLabel="Select all" />
```

The 40dp target around the 18dp box is not padding you can remove — RN gives no implicit hit
expansion, so without it the checkbox is an 18dp tap target, well under the 48dp floor.

`indeterminate` is its own state, drawn with the `remove` glyph, and takes precedence over
`checked` visually. Use it for a parent controlling a group, never as a third user-toggle state.

Always pass `accessibilityLabel` unless the checkbox sits inside a labelled row that already names it.
