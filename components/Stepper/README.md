# Stepper

```tsx
<Stepper
  active={1}
  steps={[{label: 'Service'}, {label: 'Barber'}, {label: 'Time'}, {label: 'Confirm'}]}
  onStepPress={goTo}
/>
```

For a fixed sequence the user moves through in order. For independent sections use `Accordion`; for a
place in a hierarchy, `Breadcrumbs`.

**Only completed steps and the current one are pressable,** whatever you pass. Jumping ahead past an
unfinished step skips its validation.

Mark a step that failed validation with `error: true` and say why in `supporting` — the error colour
alone doesn't tell the user what to fix.

`horizontal` for 3–5 short labels on a wide screen. Use `vertical` for anything else, and always on
compact windows: horizontal labels run out of room long before the circles do.

A finished step shows a check rather than its number, because "3" beside a done step reads as "three
left".
