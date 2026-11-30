One visible snackbar at a time, with a queue and priorities, on top of the plain `Snackbar` (which is unchanged).

```tsx
<SnackbarHost>
  <Screens />
</SnackbarHost>

const snackbar = useSnackbar();
snackbar.show({message: 'Saved', tone: 'success'});
snackbar.show({message: 'Could not sync', tone: 'error', action: {label: 'Retry', onPress: sync}});
```

Rules (the pure `snackbarReducer`, unit tested): the first message shows at once; a later one with a higher priority replaces it (tone `error` 3, `warning` 2, `info` 1, `success` 0, or a number in `priority`); an equal or lower one waits, ordered by priority then arrival; the same `id` updates in place and restarts the timer; when one goes away the best waiting one shows. Replaced messages are dropped, not re-queued. `duration` (default 6000 ms, `null` to keep it) can be set on the host and per message; a message with an action stays at least 10 s unless it sets its own (M3 gives actions the longest time). The timer pauses while the pointer is over the snackbar or focus is inside it and resumes with the time left, and Escape dismisses the visible message only while the pointer is over it or focus is inside it (an Escape meant for a dialog is left alone). Nothing in the host animates, so there is no motion to reduce. An action press runs its handler and dismisses; `showClose` adds the close control (`closeLabel` is a prop). The live region of `Snackbar` stays mounted for the host's lifetime and is empty when nothing shows, so each message is announced.

Scoped toasts, as in the coworking app where a toast belongs to one screen: `useSnackbar('book')` drops every message that component scoped, visible or waiting, when it unmounts. Apps that keep their own toast state and render `Snackbar` directly keep working. Without a host `useSnackbar` warns and does nothing.
