# Dialog

```tsx
<Dialog
  open={confirm}
  headline="Delete file?"
  actions={<><Button variant="text" onPress={cancel}>Cancel</Button><Button variant="text" onPress={del}>Delete</Button></>}
  onDismiss={cancel}>
  This can't be undone.
</Dialog>
```

The component renders the scrim and surface as an overlay, not a native Modal — so it works in the
preview and on device without Modal's platform quirks. `onDismiss` answers the scrim, Escape on the web,
Android's hardware back and VoiceOver's escape gesture. With several surfaces open, back dismisses only
the one opened last. A dialog without `onDismiss` leaves back to the app or the system.

To escape a clipping parent, wrap the tree in `<Modal transparent>` and pass the same handler as its
`onRequestClose`: a native Modal takes the back button for itself.

Actions are right-aligned and horizontal. Pass `stackedActions` when two labels would collide — RN
cannot query whether the text fits the way a container query could, so it is your call.

## Full screen

```tsx
const insets = useSafeAreaInsets(); // your safe-area library, or fixed numbers

<Dialog
  variant="fullscreen"
  open={creating}
  headline="New event"
  insets={insets}
  actions={<Button variant="text" onPress={save}>Save</Button>}
  onDismiss={cancel}>
  <EventForm />
</Dialog>
```

For a task that needs the whole of a compact window. The surface goes edge to edge with square corners. The top bar
holds a close button (it calls `onDismiss`, and is left out without one), the headline and `actions`, and the body
scrolls under it. `insets` keeps the bar and the end of the content clear of the system bars; the surface colour still
reaches the edges. `icon`, `stackedActions` and `dismissLabel` belong to the basic dialog and do nothing here. The
component does not look at the window: pass `variant` from your own breakpoint, also while the dialog is open.
The headline takes at most four lines, so at a large text size the body keeps its room; a screen reader still reads all of it.

## Localisation

Two built-in phrases: the accessible name of an overflowing body (`bodyLabel`, then the `headline`, then
`Dialog content`) and the close button of a full-screen dialog (`closeLabel`, `Close dialog`). Pass `bodyLabel` (and `dismissLabel` to expose the scrim as a named
dismiss button) in your language.

## Accessibility on the web

react-native-web 0.21 drops `accessibilityViewIsModal`, `accessibilityElementsHidden` and `accessibilityState`,
so the component writes the ARIA itself and keeps the native props for device. The surface carries
`role="dialog"` (or `alertdialog` with `role="alertdialog"`), `aria-modal="true"`, `aria-labelledby` (the
headline) and `aria-describedby` (the body: a text `children` always, any other `children` for an
`alertdialog`). Without `dismissLabel` the scrim has `aria-hidden="true"`; with it, the scrim is a named
button that stays out of the Tab order. Pass `initialFocusRef` to start focus on the safest action of a
destructive dialog.

A dialog without any control takes focus itself. After keyboard input it draws the theme's focus ring inside
its edge, in place of the browser's outline.
