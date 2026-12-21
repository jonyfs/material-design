A FAB that expands into labelled actions — for a screen with three to five related create actions.

```tsx
<FabMenu open={open} onToggle={() => setOpen(!open)} icon={<Icon name="add" />} closeIcon={<Icon name="close" />} items={[
  {key: 'note', label: 'New note', icon: <Icon name="note_add" />, onPress: newNote},
  {key: 'list', label: 'New list', icon: <Icon name="checklist" />, onPress: newList},
]} />
```

The trigger is a `ToggleFab`. Items are 56dp full-radius pills in `primaryContainer` with `onPrimaryContainer` content, 4dp apart. They arrive 40ms apart, the one nearest the FAB first, with a fade and a short rise on `standardDefaultSpatial`; under reduced motion they only fade. Keep labels to two or three words: the pills hug their text.

It is controlled: `onToggle` reports a press on the trigger, Escape and Android's back. An item does not close the menu by itself, so set `open` to false in its `onPress`. The trigger keeps one accessible name (`openLabel`) and announces whether it is expanded; `closeLabel` has no effect any more. Opening moves focus to the first item, the arrow keys, Home and End move between items, and closing gives focus back to the trigger.
