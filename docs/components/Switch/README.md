# Switch

```tsx
<Switch value={wifi} onValueChange={setWifi} accessibilityLabel="Wi-Fi" />
<Switch value={on} icons onValueChange={setOn} />
```

The thumb grows from 16dp off to 24dp on. That size change is the M3 Expressive detail most ports
drop, and it is the whole reason the switch reads as physical — it is driven by one
progress value on the standard fast spatial spring (damping ratio 0.9, about 200 ms, no bounce), so the
thumb moves once from end to end. Pressed it grows to 28dp from either end (16 to 28 from off, 24 to 28 from on). Reduced motion makes the move instant.
`rtl` mirrors the thumb. Springs from `motion.spring` must go through `toRNSpring` before
`Animated.spring`, which reads `damping` as a coefficient, not a ratio.

A switch takes effect immediately and has no "apply" step. If the change needs confirming, it is a
checkbox in a form, not a switch.
