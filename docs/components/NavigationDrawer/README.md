# NavigationDrawer

```tsx
<NavigationDrawer
  headline="Atelier"
  sections={[{header: 'Workspace', items: [{key: 'all', label: 'All files', icon: <Icon name="folder" />}]}]}
  activeKey={route}
  onChange={setRoute}
/>
```

This is the panel, not the modal behaviour. Rendered inline it is the standard always-visible drawer
for a tablet or desktop layout; for a modal drawer on a phone, put it inside a Modal with an
Animated translate — RN has no `position: fixed` or portal in the base library.

The active item is a full-width pill, the same indicator language as the bar stretched horizontally.
Group with section headers rather than dividers; headers say what the group is, dividers only that
there is one.

`accessibilityLabel` names the navigation landmark. On the web it defaults to `headline`, else "Navigation". Pass one when another
landmark on the screen would have the same name.
