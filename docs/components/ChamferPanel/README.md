# ChamferPanel

```tsx
<ChamferPanel edge><strong>SYSTEM ACTIVE</strong></ChamferPanel>
<ChamferPanel corners="all" size="lg">…</ChamferPanel>
```

Requires the `[data-theme="futurist"]` scope.

`corners="diagonal"` (default) cuts two corners and stays close to the Material silhouette.
`corners="all"` cuts four and reads considerably more aggressive — use it for one framing element
per screen, not for every panel.

A CSS border cannot follow a clip path, so `edge` paints the panel in the accent colour and covers
it with a 1px-inset overlay — the "outline" is the panel showing through. `box-shadow` will not
follow the bevel either; put glow on a wrapper instead.
