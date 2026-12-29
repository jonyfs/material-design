# RangeSlider

```tsx
<RangeSlider value={[min, max]} onChange={([a, b]) => setRange(a, b)}
  min={0} max={300} step={10} minGap={20}
  format={(n) => new Intl.NumberFormat('pt-BR', {style: 'currency', currency: 'BRL', maximumFractionDigits: 0}).format(n)}
  labels={['Minimum price', 'Maximum price']} />
```

The thumbs stop at each other (minus `minGap`) instead of swapping, so a drag never hands your finger to the other end. A press anywhere on the track moves the nearer thumb. The arrow keys and the VoiceOver or TalkBack swipe up and down move the focused thumb one step.

Always pass `format` for money or time: the readout and the thumb's label show its text. The label is drawn over the readout, and with a thumb near the start it can hide it while the thumb is pressed or focused.

While a thumb is pressed or keyboard-focused, a label above it shows its value (through `format`), and a press tints the thumb. One label shows at a time; the pressed thumb's wins.

The track stops short of each thumb (6dp past its edge), so a thumb's keyboard focus ring does not cross it.
