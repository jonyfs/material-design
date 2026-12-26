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

The sheet slides in from the edge by its own laid-out height, and out the same way, also after its content has
changed height. Reduced motion keeps the fade and drops the slide. Both variants fill and clip to their container, so
give a `standard` sheet a parent as tall as the screen, not one as tall as its content: the sheet takes at most 92% of it.

On a window wider than 640dp the sheet keeps that width, the M3 maximum, and sits centred. Side margins in `style`,
for example `marginHorizontal`, inset it. The sheet owns `alignSelf`: a value passed in `style` is ignored, so it stays on the
bottom edge.

`bottomInset` is what the home indicator or the navigation bar covers, for example `useSafeAreaInsets().bottom`. It
adds that much room below the content; the surface still reaches the edge.
