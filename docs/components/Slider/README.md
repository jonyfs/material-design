# Slider

```tsx
<Slider value={volume} onValueChange={setVolume} accessibilityLabel="Volume" />
<Slider value={n} min={0} max={10} step={1} onValueChange={setN} />
```

Tap, drag, arrow keys and the VoiceOver or TalkBack swipe up and down all move it. The handle is the
Expressive bar (4×44), not the old circular knob; while pressed or keyboard-focused it narrows to 2dp.

A label above the handle shows the value while it is pressed or keyboard-focused. It reads `valueText`,
or the number when there is none; pass `formatValue` for a unit or a time:

```tsx
<Slider value={position} max={duration} formatValue={(s) => clock(s)} onValueChange={seek} accessibilityLabel="Playback position" />
```

The label is drawn over whatever sits above the slider, 12dp from the handle. An ancestor with
`overflow: 'hidden'` cuts it, so leave about 56dp above the control there.

Give a stepped slider a `step` and the value snaps; leave it off for a continuous value. Always set
`accessibilityLabel` — an unlabelled adjustable announces only a number.

The track stops 6dp short of the handle on each side, as in M3, so the keyboard focus ring lies on the surface behind the slider and not across the track.
