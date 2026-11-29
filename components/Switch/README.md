# Switch

```tsx
<Switch value={wifi} onValueChange={setWifi} accessibilityLabel="Wi-Fi" />
<Switch value={on} icons onValueChange={setOn} />
```

The thumb grows from 16dp off to 24dp on. That size change is the M3 Expressive detail most ports
drop, and it is the whole reason the switch reads as physical — it is driven by a spring on an
Animated.Value, native driver on device.

A switch takes effect immediately and has no "apply" step. If the change needs confirming, it is a
checkbox in a form, not a switch.
