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
or inline for a contextual list. Keep it mounted and flip `open`: it fades in and out, and a leaving
menu takes no press, key or focus. Rendering it conditionally still works, without the motion.

With `onDismiss`, Escape and Android's hardware back close the menu, and only the menu when it is inside
a Dialog. Inside a native `<Modal>` pass the same handler as `onRequestClose`. Without `onDismiss` the
menu is a fixed part of the page and leaves both alone.

An icon without a `size` is 24dp, and a disabled item shows its content in `onSurface` at 38%.

Keep menus to a single screen's worth — past ~8 items it wants a full-screen list or a Select.
Trailing text is for shortcuts, not for secondary labels.
