Top-level destinations with the expressive indicator — use in place of NavigationBar when the product is on the expressive motion scheme.

```tsx
<ExpressiveNavBar activeIndex={0} items={[
  {label: 'Home', icon: <Icon name="home" />, activeIcon: <Icon filled>home</Icon>},
  {label: 'Search', icon: <Icon name="search" />},
]} onChange={setTab} />
```

The indicator morphs from a 12dp radius at 56px wide to a full radius at 64px on a fast spatial spring, and the active label steps up to the emphasized label weight.
