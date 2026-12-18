# Card

```tsx
<Card><Text>Elevated by default</Text></Card>
<Card variant="filled" onPress={open}><Text>Tappable</Text></Card>
<Card variant="outlined" style={{gap: 8}}><Text>Hairline</Text></Card>
```

Elevation is the thing to get right, and there are two traps.

RN expresses shadow as five iOS props and one Android `elevation` number, and a card that sets only
one is silently flat on the other platform — so spread an `elevation.levelN` token rather than
writing shadow values by hand.

**Shadow and clipping cannot share a View.** On iOS `overflow: 'hidden'` cancels `shadow*` outright,
so an elevated card that clips its own media loses its elevation. Pass `clip` when you need
edge-to-edge media and the component adds an inner wrapper to do the clipping; do not set
`overflow: 'hidden'` in `style` yourself.

For a header image, pass it as `media`. It runs edge to edge and follows the card's rounded corners,
and the children below it keep their 16dp padding:

```tsx
<Card media={<Image source={cover} style={{height: 160}} />}>
  <Text>Weekly summary</Text>
</Card>
```

On a clipped card (`clip` or `media`) the padding lives inside the clipping wrapper, not on the card
itself. Content layout passed in `style` (`padding*`, `gap`, `rowGap`, `columnGap`, `alignItems`,
`justifyContent`, `flexDirection`, `flexWrap`) moves there with it, so `style={{gap: 8}}` still spaces
the children and `style={{padding: 0}}` lets them run full bleed. Everything else in `style` (size,
margin, colour) stays on the card.

Pass `onPress` only when the whole card is the target. A card with a button inside should not also
be pressable: on device the outer press wins and the button becomes unreachable.

`gap` works in RN 0.71+ and is the right way to space a card's children. On older versions use
margins on the children.
