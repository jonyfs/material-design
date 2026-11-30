The M3 canonical list-detail layout: a list and the detail of the selected item side by side on a wide window, one at a time on a narrow one.

```tsx
<ListDetailLayout
  list={<MessageList onOpen={setId} />}
  detail={id ? <Message id={id} /> : <Placeholder />}
  selected={id != null}
  onBack={() => setId(null)}
/>
```

`NavigationSuite` covers app navigation; this covers one screen. At `breakpoint` (default 840dp, the expanded window class) and up both panes show with a divider, the list at `listWidth` (360dp). Below it one pane shows: the list, or, when `selected`, the detail under a 48dp back button (`backLabel`, default "Back"). The decision is `listDetailMode` (unit tested) and uses the layout's own width, not the window; `width` overrides it. The list stays mounted when hidden, so scroll and state survive. The list comes first in the DOM, so Tab order follows reading order. Opening an item moves focus to the detail pane and going back moves it to the list pane (`focusTarget`, unit tested); the panes are labelled regions (`listLabel`, `detailLabel`) and are not tab stops. RTL mirrors the row, the divider and the back arrow. At expanded width with nothing selected, `detail` is still drawn, so pass a placeholder.
