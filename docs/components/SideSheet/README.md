# SideSheet

```tsx
<SideSheet
  open={open}
  variant="modal"
  width={320}
  headline="Filters"
  actions={<Button variant="filled" onPress={apply}>Apply</Button>}
  onDismiss={close}>
  <FilterGroups />
</SideSheet>
```

`width` is clamped to **256–400dp** and the clamp is deliberate. Past 400 a side sheet stops being a
sheet and becomes a list-detail pane — which is an adaptive layout decision, handled by giving the
detail its own pane at a wider window class, not by widening a sheet. If you are reaching for 500,
you want a different layout.

Same standard/modal split as `BottomSheet`: standard leaves the page usable, modal scrims it and
takes dialog semantics. A modal sheet's `onDismiss` answers the close button, the scrim, Escape on the web,
Android's hardware back and VoiceOver's escape gesture.

`actions` pins to the bottom of the sheet rather than scrolling with the content, so a long filter
list never pushes Apply out of reach. Put exactly the committing action there; secondary choices
belong in the body.
