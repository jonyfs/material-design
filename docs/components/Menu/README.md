# Menu

```tsx
<Menu
  options={[
    {key: 'edit', label: 'Edit', icon: <Icon name="edit" />},
    {key: 'share', label: 'Share', trailing: '⌘S'},
    {key: 'delete', label: 'Delete', divider: true},
  ]}
  onSelect={handle}
/>
```

This is the surface, not the anchoring. On the web the menu positioned itself against a trigger and
portalled out; RN has neither in the base library, so render this inside a Modal for an overlay menu
or inline for a contextual list. It takes `open` so it can be toggled without the caller unmounting
it.

Keep menus to a single screen's worth — past ~8 items it wants a full-screen list or a Select.
Trailing text is for shortcuts, not for secondary labels.
