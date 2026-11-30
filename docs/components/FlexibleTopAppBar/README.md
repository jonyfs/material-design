A medium or large top app bar that collapses into a 64dp bar as content scrolls.

```tsx
const [offset, setOffset] = React.useState(0);
<LargeFlexibleTopAppBar title="Inbox" scrollOffset={offset} leading={back} trailing={search} />
<ScrollView scrollEventThrottle={16} onScroll={(e) => setOffset(e.nativeEvent.contentOffset.y)} />
```

The bar keeps no scroll state: `scrollOffset` is the content offset in dp, and the height, title cross-fade and tonal change all derive from it (`appBarCollapse.js`, unit tested). The headline title is removed from the accessibility tree once the small title takes over, so a screen reader never reads the heading twice. With reduced motion the cross-fade is a single swap. Use `TopAppBar` when the bar should not collapse.
