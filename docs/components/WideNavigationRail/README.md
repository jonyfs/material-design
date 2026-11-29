# WideNavigationRail

```tsx
<WideNavigationRail items={items} activeIndex={0} onChange={setIndex} expanded
  header={<IconButton icon={<Icon name="menu" />} aria-label="Menu" />} />
<ModalWideNavigationRail open={open} onDismiss={close} items={items} activeIndex={0} />
```

This is what Expressive wants on tablet and desktop instead of stretching a bottom bar across the
width. Collapsed it is a 96dp icon rail; expanded it is 260dp with labels beside the icons.

Rule of thumb by window class: compact → `ShortNavigationBar`; medium → collapsed rail, or
`ModalWideNavigationRail` when labels are needed; expanded and up → expanded rail.
