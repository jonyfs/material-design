A medium or large top app bar that collapses into a 64dp bar as content scrolls.

```tsx
const y = React.useRef(new Animated.Value(0)).current;
const onScroll = React.useMemo(() => Animated.event([{nativeEvent: {contentOffset: {y}}}], {useNativeDriver: false}), [y]);
<LargeFlexibleTopAppBar title="Inbox" scrollOffset={y} leading={back} trailing={search} />
<ScrollView scrollEventThrottle={16} onScroll={onScroll} />
```

With an `Animated.Value` the bar follows the scroll without its component rendering, except where a title or the tint changes over. It must run on the JS driver (`useNativeDriver: false`), because the bar's height is layout. A number works too (`scrollOffset={offset}` from state), and renders the bar on every change. The bar does not move the content, so it does not snap a half-collapsed position when the scroll ends.

The bar keeps no scroll state: `scrollOffset` is the content offset in dp, and the height, title cross-fade and tonal change all derive from it (`appBarCollapse.js`, unit tested). The headline title is removed from the accessibility tree once the small title takes over, so a screen reader never reads the heading twice. Fully collapsed, the bar fades to `surfaceContainer`. With reduced motion the title cross-fade is a single swap. Use `TopAppBar` when the bar should not collapse.
