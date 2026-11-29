The app's search entry point, with the focus morph and mutable leading icon Expressive asks for.

```tsx
<SearchBar
  placeholder="Search components"
  suggestions={['Buttons', 'Chips', 'Text field']}
  onSelect={handle}
  trailing={<IconButton icon={<Icon name="mic" />} aria-label="Voice search" />} />
```

56dp tall, full radius at rest. On focus it flattens its bottom corners to large-increased, lifts to level 3, and the suggestion sheet continues its shape. The leading glyph becomes a back arrow while active.
