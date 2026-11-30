An expressive menu: visually separate groups of plain actions, a single choice, or independent toggles.

```tsx
<GroupedMenu
  groups={[
    {key: 'view', label: 'Layout', selectionMode: 'single', selected: [layout], items: [{key: 'list', label: 'List'}, {key: 'grid', label: 'Grid'}]},
    {key: 'show', label: 'Show', selectionMode: 'multiple', selected: shown, items: [{key: 'sender', label: 'Sender'}]},
  ]}
  onSelectionChange={(group, next) => update(group, next)}
  onDismiss={close}
/>
```

Selection is controlled per group. Choosing an item in a `single` or `multiple` group does not close the menu (those are settings); plain items call `onAction`. Items are `menuitemradio` / `menuitemcheckbox` with `aria-checked` inside `role="group"` named by the heading, with one roving tab stop across all groups. Checked items show a check, not colour alone. `labels.menu` names the menu (default "Menu"). Selection logic is in `menuSelection.js` (unit tested). Use `Menu` for a flat list of actions.
