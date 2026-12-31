# Carousel

```tsx
<Carousel items={[{media: <img src="a.jpg" alt="" />, label: 'Coastal walk', supporting: '12 photos'}]} />
<CenteredHeroCarousel items={items} />
<UncontainedCarousel items={items} />
```

Pick by what the collection means: **multi-browse** (default) when every item is a peer and the
strip should say "there is more"; **hero** when one item should dominate; **uncontained** when the
count matters less than the items and a crop treatment would be fussy.

## Multi-browse keylines

Multi-browse uses the M3 arrangement by default (`layout="keylines"`): large items, one medium and one small item
fill the viewport, and each changes width as the strip scrolls, so the media is masked instead of pushed off the
edge. `layout="fixed"` gives every item one width. `layout` has no effect on hero or uncontained.

- Media is drawn at the large width, centred in its item. Make it fill its box (`flex: 1`).
- A small item hides its caption; the caption is still read by screen readers.
- Keyboard focus on a medium, small or off-screen item scrolls until it is large.
- With reduced motion, when every item fits, and in a strip narrower than about 272px, the items keep one width.
- A large item can be as narrow as 112px and its caption is one line, so keep labels short.

With `onSelect`, an item that draws no `label` or `supporting` text needs `accessibilityLabel`, or its button has no name.

Always give items real media. A carousel of empty boxes has no reason to exist.

**Give it enough items to overflow.** The crop treatment and the nav arrows are gated on real
overflow: if the items fit the track at full width, the strip renders as a plain equal-width row
with no slivers and no arrows. That is deliberate — multi-browse only means anything when there is
more to browse, and cropping a strip that already fits leaves empty bars marooned in open space
beside arrows that cannot scroll. Rule of thumb: at least twice as many items as fit on screen.
