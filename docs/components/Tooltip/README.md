# Tooltip

```tsx
<Tooltip variant="plain" placement="bottom">Archive</Tooltip>

<Tooltip
  variant="rich"
  subhead="Morphing shapes"
  actions={[{label: 'See shapes', onPress: open}, {label: 'Dismiss', onPress: hide}]}>
  Around 35 shapes that interpolate between one another on press and hover.
</Tooltip>
```

The two variants carry **different ARIA roles**, and that is the whole reason both exist. Plain is
`role="tooltip"`: it describes, it holds no focusable children, and a screen reader announces it as
a description of the thing it is attached to. Rich is `role="dialog"`: it explains, it contains
buttons, and those buttons need to be reachable. Swapping the roles hides the rich variant's actions
from assistive tech entirely — the text is announced and the buttons are not.

So the choice is not about length. **If it contains something you can press, it is rich.**

Plain has no line clamp: a plain tooltip is content-sized, so a clamp could only fire on text that
fits. M3 caps plain tooltips at a short phrase by contract — if the string is long enough that you
want to truncate it, the right component is rich.

`placement` is a hint, not a guarantee: on a real screen the tooltip flips when it would leave the
viewport, which is why the specimen shows both and the prop takes the preferred side.

`accessibilityLabel` names the rich tooltip's dialog. It defaults to `subhead`; pass one when there is no subhead.
