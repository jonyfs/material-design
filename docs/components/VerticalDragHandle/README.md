The thin bar between two side-by-side panes that you drag to resize them.

```tsx
<View style={{flexDirection: 'row'}}>
  <List style={{width: listWidth}} />
  <VerticalDragHandle accessibilityLabel="Resize list pane" value={listWidth} min={240} max={480} onValueChange={setListWidth} />
  <Detail style={{flex: 1}} />
</View>
```

A window splitter: `role="separator"`, focusable, with `aria-valuenow/min/max` for the size of the pane before it. Controlled by `value` (dp). Arrow keys resize by `step` (mirrored in RTL), Home and End jump to the ends. The bar is 4dp but the pressable itself is 48dp wide; it thickens while pressed or focused and shows a focus ring. Drag and key maths is in `dragHandle.js` (unit tested). `accessibilityLabel` is required.
