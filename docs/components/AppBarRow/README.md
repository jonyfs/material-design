A row of app bar actions that moves the ones that do not fit into an overflow menu.

```tsx
<AppBarRow actions={[
  {key: 'search', label: 'Search', icon: <Icon name="search" />, onPress: search},
  {key: 'delete', label: 'Delete', icon: <Icon name="delete" />, onPress: remove},
]} />
```

Use it in the `trailing` slot of a top app bar. Each action needs a `label`: it is the button's accessible name and the text of its overflow menu entry. The row measures its own width (`actionFit.js`, unit tested) and the overflow button takes one 48dp slot only when something overflows. The menu closes on selection, Escape, Android's hardware back, or when the row grows enough to show everything. `labels.overflow` renames the overflow button (default "More actions").
