# NavigationBar

```tsx
<NavigationBar
  destinations={[
    {key: 'home', label: 'Home', icon: <Icon name="home" />, activeIcon: <Icon name="home" filled />},
    {key: 'search', label: 'Search', icon: <Icon name="search" />},
  ]}
  activeKey={tab}
  onChange={setTab}
/>
```

3–5 destinations — two is a job for tabs, six does not fit a phone width. Pass `activeIcon` for the
filled variant; RN cannot derive it from the FILL axis, so the caller owns the pairing.

**It is not self-positioning.** Wrap it with the safe-area bottom inset (`useSafeAreaInsets().bottom`)
or it sits under the home indicator — RN has no `env(safe-area-inset-bottom)` in the base library.
Keep it outside any ScrollView.

`accessibilityLabel` names the navigation landmark. Pass one when a screen has more than one.
