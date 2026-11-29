The trigger of a FAB menu: a rounded-square container that morphs into a full-radius circle, with the glyph swapping to a close glyph.

```tsx
<ToggleFab label="Create" icon={<Icon name="add" />} expanded={open} onExpandedChange={setOpen} />
{open ? <Fab variant="secondary" label="New note" icon={<Icon name="edit_note" />} /> : null}
```

Controlled: `expanded` is the same flag that shows the menu items. The accessible name is one stable `label` and the state is `aria-expanded` (plus `aria-haspopup="menu"` unless `controlsMenu` is false). The morph is a 200ms timing of radius, colour and rotation, and snaps under reduced motion. 56dp (or 96dp `large`). `FabMenu` keeps its own trigger; use `ToggleFab` when you lay the actions out yourself.
