# Banner

```tsx
<Banner tone="warning" title="Trial ends in 3 days"
  actions={[{label: 'Upgrade', onPress: upgrade}]}>
  Your bookings stay visible after it ends, but you can't add new ones.
</Banner>

<Banner tone="error" onDismiss={hide}>Sync paused. Changes are saved on this device.</Banner>
```

**Banner vs Snackbar:** a snackbar reports something that just happened and leaves on a timer. A banner
describes a condition that is **still true** and stays until it changes. Put "sync is paused" in a
snackbar and it disappears while sync is still paused.

Place it at the top of the content, below the app bar. It pushes content down; it never overlays.

**At most two actions.** A third decision is a dialog.

Actions are text buttons. In `success`, `warning` and `error` they take the container's own on-colour, because
`primary` is not paired with a tinted container and fell under 4.5:1 on some themes. `info` keeps `primary`.

The contrast is judged with the pressed state layer on, which focus shares. Where the usual colour drops under 4.5:1
there, the action takes the other one: `onSurface` for `info` (23 of the shipped light themes), and `primary` for a
tinted tone (only some generated variants). If neither reaches 4.5:1, it takes the better of the two, and the pressed layer is black or white instead of the label's
color, so the label keeps 4.5:1 while pressed.

Only `error` is announced assertively. A banner on first paint isn't news, and making every tone an
alert would interrupt a screen reader on every page load. iOS has no live regions, so the title and text are
spoken there each time they change, and for `error` also when the banner appears. That needs text children (a
string, numbers, `Text`); with any other element inside only the title is spoken.

Omit `onDismiss` for conditions the user has to resolve rather than ignore.

M3 has no warning or success role, so `warning` uses the tertiary container and `success` the secondary.
Both follow the theme; neither invents an amber or green that wouldn't.
