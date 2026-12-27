# IconButton

```tsx
<IconButton icon={<Icon name="more_vert" />} accessibilityLabel="More options" onPress={open} />
<IconButton variant="tonal" icon={<Icon name="favorite" />} selected={liked} accessibilityLabel="Like" />
```

`accessibilityLabel` is required in the type, not optional. RN announces nothing for an unlabelled
icon button — not the glyph, not the name, nothing — so an unlabelled one is invisible to a screen
reader user rather than merely awkward.

**`hitSlop` is doing real work.** The 40dp container is the visual size; the touch target has to be
48dp, and RN does not pad it for you the way a padded web button does. The component sets hitSlop to
close the gap without changing layout, and the vertical reach grows with the system text size. Do not override it downward.

Only for actions whose icon is unambiguous. If it needs a tooltip to be understood, it needs a label,
which means it is a Button.

`size` takes a size name, `xs` to `xl` (Button's 32, 40, 56, 96 and 136dp containers with the M3 icon button icons of 20, 24, 24, 32 and 40dp), or any number of dp. The default is 40, the same as `s`. The touch target is at least 48dp at every size.
