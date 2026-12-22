# Snackbar

```tsx
<Snackbar action={{label: 'Undo', onPress: restore}} onDismiss={hide}>
  Draft discarded.
</Snackbar>

<Snackbar multiline showClose action={{label: 'Retry', onPress: send}} onDismiss={hide}>
  Could not send. Check the connection and try again.
</Snackbar>
```

The palette is inverse by contract — `inverseSurface` on `inverseOnSurface` — because a snackbar
sits over arbitrary content and has to stay legible against whatever it covers. Do not theme it back
to `surface`: it would disappear into half the screens it appears on.

**One action, never two.** A second decision under a timer is a dialog. `showClose` is not a second
action — it is an escape hatch for a message that takes long enough to read that the timer is a
problem, which is also when `multiline` is right.

Single-line centres the action beside the text at 48dp; `multiline` drops it below and the height
goes to 68dp. Both are M3 metrics rather than free choices, so pick by how long the text is.

`inline` renders it in flow instead of pinned — that is for specimen pages and layout previews, not
for a real app, where a snackbar belongs at the bottom of the screen above any bottom bar.

The message is announced politely by the live region on Android and the web. iOS has no live regions, so it
is spoken there each time the bar opens. That needs text children (a string, numbers, `Text`): with any other
element inside, the bar stays silent on iOS.

Keep the `Snackbar` mounted and toggle `open`, or use `SnackbarHost`. On Android and the web a bar that mounts
already open brings its live region and its message together, and many screen readers do not announce that.
