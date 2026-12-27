# WideNavigationRail

```tsx
<WideNavigationRail items={items} activeIndex={0} onChange={setIndex} expanded
  header={<IconButton icon={<Icon name="menu" />} aria-label="Menu" />} />
<ModalWideNavigationRail items={items} activeKey="home" onChange={setKey} />
```

This is what Expressive wants on tablet and desktop instead of stretching a bottom bar across the
width. Collapsed it is a 96dp icon rail; expanded it is 260dp with labels beside the icons.

Rule of thumb by window class: compact → `ShortNavigationBar`; medium → collapsed rail, or
the expanded rail (`ModalWideNavigationRail`) when labels are needed; expanded and up → expanded rail.

`ModalWideNavigationRail` is currently an alias that always renders the expanded rail inline. It has no scrim, slide or focus trap and takes no `open` or `onDismiss`; use `Dialog` or `SideSheet` when an overlay is needed.

`accessibilityLabel` names the navigation landmark. Pass one when a screen has more than one.
