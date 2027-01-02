# Image

```tsx
<Image src={shop.photo} accessibilityLabel="The front of the shop" aspectRatio={16 / 9} />
<Image src={shop.qrCode} accessibilityLabel="QR code to book a visit" resizeMode="contain" shape="none" />
<Image src={banner} decorative shape="large" />
```

**A photo, logo or QR code** in a corner of the theme's shape scale (`shape`, default `medium`), at a fixed
`aspectRatio` (default 1). It is as wide as its parent unless `style` says otherwise. To size it, set `width` and
`aspectRatio`, not `height`.

**Give it `accessibilityLabel` or `decorative`.** The types require one of the two. Use `decorative` only when the
text around the picture already says everything it shows.

While the picture loads a [`Skeleton`](../Skeleton/README.md) covers the box. After an error, or with no `src`, a
broken image mark takes its place, or your `fallback`. The box keeps its size and its name in every state, so
nothing below it moves. A new `src` starts over.

Use `resizeMode="contain"` for a logo or a QR code, which must not be cropped. A QR code also needs its own light
background and quiet zone in the picture itself, or it will not scan in dark mode.

For a person use `Avatar`.
