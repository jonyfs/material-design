# BottomSheet

```tsx
<BottomSheet open={open} variant="modal" header="Share" onDismiss={close}>
  <ShareTargets />
</BottomSheet>

<BottomSheet open variant="standard" height={h} onHeightChange={setH}>
  <Filters />
</BottomSheet>
```

`standard` coexists with the page — no scrim, content behind stays reachable, and it is the right
choice when the sheet is a persistent surface rather than an interruption. `modal` blocks: it lays a
scrim, takes dialog semantics, and needs `onDismiss`, which also answers Escape on the web, Android's
hardware back and VoiceOver's escape gesture.

**The drag handle only appears when `onHeightChange` is wired.** A handle on a fixed sheet is a
control that does nothing, which is worse than no handle — it advertises a gesture the sheet will not
answer. If you want the affordance, own the height.

`height` is the resting height, not a maximum. Content taller than it scrolls inside; the sheet does
not grow to fit, because a sheet that sizes to its content stops being a predictable surface.
