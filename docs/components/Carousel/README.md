# Carousel

```tsx
<Carousel items={[{media: <img src="a.jpg" alt="" />, label: 'Coastal walk', supporting: '12 photos'}]} />
<CenteredHeroCarousel items={items} />
<UncontainedCarousel items={items} />
```

Pick by what the collection means: **multi-browse** (default) when every item is a peer and the
strip should say "there is more"; **hero** when one item should dominate; **uncontained** when the
count matters less than the items and a crop treatment would be fussy.

Always give items real media. A carousel of empty boxes has no reason to exist.

**Give it enough items to overflow.** The crop treatment and the nav arrows are gated on real
overflow: if the items fit the track at full width, the strip renders as a plain equal-width row
with no slivers and no arrows. That is deliberate — multi-browse only means anything when there is
more to browse, and cropping a strip that already fits leaves empty bars marooned in open space
beside arrows that cannot scroll. Rule of thumb: at least twice as many items as fit on screen.
