# DockedToolbar

```tsx
<DockedToolbar>
  <IconButton icon={<Icon name="format_bold" />} aria-label="Bold" />
  <IconButton icon={<Icon name="format_italic" />} aria-label="Italic" />
</DockedToolbar>

<FlexibleBottomAppBar arrangement="spaced" fab={<Fab icon={<Icon name="add" />} />}>
  <IconButton icon={<Icon name="search" />} aria-label="Search" />
</FlexibleBottomAppBar>
```

`DockedToolbar` is the replacement for `BottomAppBar`, which is deprecated upstream. Use it for a
row of actions on the content, docked to an edge. Use `Toolbar variant="floating"` instead when the
bar should float over scrolling content.

Do not put navigation in a toolbar. Navigation goes in a navigation bar or rail; toolbars carry
actions on the current content.
