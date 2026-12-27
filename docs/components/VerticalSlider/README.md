A slider on its side, for volume, brightness and other levels where more is up.

```tsx
<VerticalSlider accessibilityLabel="Volume" value={volume} onValueChange={setVolume} valueText={`${volume} percent`} />
```

Controlled: pass `value` and update it from `onValueChange`. The bottom is the minimum. The control is 48dp wide so the touch target is real. Keyboard: Up/Right increase, Down/Left decrease, Page keys take ten steps, Home/End jump; the keys are not mirrored in RTL because a vertical axis has no reading direction. The VoiceOver or TalkBack swipe up and down moves one step. While pressed or keyboard-focused, a label on the trailing side shows the value (`valueText`, or `formatValue(value)`). `accessibilityLabel` is required. Position maths is in `sliderVertical.js` (unit tested).

The track stops 6dp short of the handle on each side, as in M3.
