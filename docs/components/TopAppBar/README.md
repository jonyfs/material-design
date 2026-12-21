# TopAppBar

```tsx
<TopAppBar
  variant="small"
  title="Inbox"
  leading={<IconButton icon={<Icon name="arrow_back" />} aria-label="Back" />}
  trailing={<><IconButton … /><IconButton … /></>}
  scrolled={offset > 0}
/>
```

Four variants, and the only real difference is **how much vertical room the title gets**: small and
center are both 64dp, medium is 112dp, large is 152dp. Measured on the specimen page, in that order.
Pick by how much the title matters on that screen, not by how the bar looks.

`center` takes **one** trailing action, not two. That is an M3 rule and it is also a layout
constraint: at 330px a centred title has no slack left to distribute and renders identically to
`small`, so the variant stops being visible at all. If you need two actions, you need `small`.

`scrolled` is the only state the bar has. M3 replaced the elevation shadow with a **tonal shift** —
`surface` to `surfaceContainer` — so at rest the bar is indistinguishable from the page, by design.
The shift fades, also under reduced motion.
Wire it to your scroll offset or the bar never separates from content.

The title keeps its `numberOfLines={1}` clamp, unlike most labels in this library: it shares a flex
row with leading and trailing actions, so its box genuinely compresses and truncating is the intended
outcome rather than a rounding error.
