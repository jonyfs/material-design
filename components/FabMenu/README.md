A FAB that expands into labelled actions — for a screen with three to five related create actions.

```tsx
<FabMenu items={[
  {label: 'New note', icon: <Icon name="note_add" />},
  {label: 'New list', icon: <Icon name="checklist" />},
]} onSelect={handle} />
```

Items stagger in on the default spatial spring, newest-nearest-the-FAB first; the trigger morphs to a full radius and rotates its glyph 45°. Keep labels to two or three words — the pills hug their text.
