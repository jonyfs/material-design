# Breadcrumbs

```tsx
<Breadcrumbs
  items={[
    {label: 'Shops', onPress: () => nav('/shops')},
    {label: 'Rua Aurora', onPress: () => nav('/shops/aurora')},
    {label: 'Staff'},
  ]}
/>
```

For **deep, stable hierarchies** — a file tree, a product category, an admin area. In a flow use
`Stepper`. In a two-level app the top app bar's back arrow already says it.

**On compact windows, prefer the back arrow.** A trail that wraps onto two lines on a phone costs more
room than it saves.

The last item is the current page: give it no `onPress`. It isn't a link and is marked
`aria-current="page"`.

Past `maxItems` (default 4) the middle collapses into an expandable "…". The root and the last two levels
always stay, because the root orients and the parent is the most likely destination.

The separator flips in RTL.
