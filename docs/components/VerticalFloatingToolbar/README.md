An upright floating toolbar: a 64dp wide pill of actions at the side of the screen.

```tsx
<VerticalFloatingToolbar accessibilityLabel="Editing tools" fab={<Fab size="small" accessibilityLabel="Add" icon={add} />}>
  <IconButton accessibilityLabel="Bold" icon={bold} />
  <VerticalToolbarDivider />
  <IconButton accessibilityLabel="Share" icon={share} />
</VerticalFloatingToolbar>
```

`role="toolbar"` with `aria-orientation="vertical"` and a required `accessibilityLabel`. Actions are your own labelled IconButtons, tabbed top to bottom. The optional `fab` sits at the end of the column. Place it absolute in a screen-filling container, outside any ScrollView; `vibrant` uses `primaryContainer`. Use `Toolbar` for the horizontal form.
