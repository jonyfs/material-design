# Skeleton

```tsx
<SkeletonGroup label="Loading appointments">
  <View style={{flexDirection: 'row', gap: 12}}>
    <Skeleton variant="circle" width={40} />
    <Skeleton lines={2} style={{flex: 1}} />
  </View>
  <Skeleton variant="rect" aspectRatio={16 / 9} />
</SkeletonGroup>
```

A skeleton is only worth it when it **predicts the real layout**. Put the circle where the avatar will
be and the lines where the text will be, at the same sizes. One grey block for the whole card tells the
user nothing a spinner wouldn't, and the content arriving then reflows instead of revealing.

**Always wrap in one `SkeletonGroup`.** The group is the busy region a screen reader announces once; the
bars themselves are hidden. Twelve bars each saying "loading" is noise.

The pulse keeps running under reduced motion: it only fades. Don't add a shimmer on top: its gradient needs tuning per surface
colour, while the opacity pulse is correct in every palette and both modes.

If loading usually takes under ~300ms, show nothing. A skeleton that flashes for 150ms reads as a glitch.
