# VariableHeading

```tsx
<VariableHeading as="h1">Quantum network</VariableHeading>
<VariableHeading trigger="scroll">Telemetry</VariableHeading>
<VariableHeading trigger="none" axes={{wght: 700, wdth: 140, slnt: -4}}>Locked</VariableHeading>
```

Requires the `[data-theme="futurist"]` scope and a genuinely variable face — this ships Roboto
Flex. Google Sans and static Roboto have no axes and render at one weight, silently.

Axes animate through `@property`-registered custom properties, not `font-variation-settings`
directly. That shorthand is not interpolable: animating it snaps instead of morphing. This is the
most common way the effect is got wrong.

Display sizes only. Axis motion on body copy makes text unreadable while it moves.
