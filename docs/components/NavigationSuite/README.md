Adaptive navigation: the same destinations as a bar, a rail or a drawer depending on the window.

```tsx
<NavigationSuite destinations={dests} activeKey={tab} onChange={setTab}>
  {screen}
</NavigationSuite>
```

Rule (as in Compose `NavigationSuiteScaffold`, unit tested in `navSuiteType.js`): a bar when the width is under 600dp or the height under 480dp, a rail otherwise, and a permanent drawer only with `drawerWhenExpanded` at 840dp and up. Size comes from the window; `width` and `height` override it for a container narrower than the window. Only one navigation component is mounted at a time, so there is one landmark and one tab order, and navigation precedes the content in focus order. Place it in a screen-filling container.

Where the page has a second navigation, pass `accessibilityLabel` so the two landmarks have different names.
