# Switch

```tsx
<Switch value={wifi} onValueChange={setWifi} accessibilityLabel="Wi-Fi" />
<Switch value={on} icons onValueChange={setOn} />
```

The thumb grows from 16dp off to 24dp on. That size change is the M3 Expressive detail most ports
drop, and it is the whole reason the switch reads as physical — it runs
on the standard fast spatial spring (damping ratio 0.9, about 200 ms, no bounce), so the thumb moves once from
end to end. Pressed it grows to 28dp from either end (16 to 28 from off, 24 to 28 from on). Reduced motion makes the
move instant and keeps the colour change smooth.

`icons` shows an icon on both states: a close glyph when off and a check when on. The off thumb is then 24dp
instead of 16dp, so that the icon fits.

`rtl` mirrors the thumb. The springs come from the theme (`useTheme().motion`).

A switch takes effect immediately and has no "apply" step. If the change needs confirming, it is a
checkbox in a form, not a switch.

At reduced contrast the off icon takes `onSurface` or `inverseSurface`, because the M3 token is close to 1:1 on the thumb there.
