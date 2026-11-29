# Slider

```tsx
<Slider value={volume} onValueChange={setVolume} accessibilityLabel="Volume" />
<Slider value={n} min={0} max={10} step={1} onValueChange={setN} />
```

Tap-to-seek works everywhere; drag works under the web shim. There is no base-library gesture
primitive that drags identically across web and native, so for true native drag wrap the handle in a
`PanResponder` in your app. The handle is the Expressive bar (4×44), not the old circular knob.

Give a stepped slider a `step` and the value snaps; leave it off for a continuous value. Always set
`accessibilityLabel` — an unlabelled adjustable announces only a number.
