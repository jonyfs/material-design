# NowBar

```tsx
<View style={{flex: 1}}>
  <View style={{flex: 1}}>{screen}</View>
  <NowBar open={!!visit} label="Now" title={visit?.client ?? ''} since={visit?.startedAt}
    onPress={openVisit} action={{label: 'Finish', onPress: finishVisit}} />
  <NavigationBar {...navigation} />
</View>
```

**What is in progress stays in sight.** Someone who starts a job and goes to another screen keeps its name, its time and
the way to finish it.

**It is part of the layout.** Put it between the content and the navigation bar; with a rail or a drawer, at the foot of the
content column, with `bottomInset` for the home indicator. Closed, it takes no room. It does not float, so it never
hides the last row of a list. A `Snackbar` inside the content opens above it.

**Two controls.** The text opens the job (`onPress`), the button acts on it (`action`). The button is tonal: the screen
behind has its own filled one. Leave the bar out of the screen that already shows the job.

The button takes half of the bar at most, so keep its label to a word or two.

**Move the focus when the action ends the job.** The bar leaves with the button that was pressed, so send keyboard and
screen reader focus to what comes next, such as the summary of the job.

**The title is on every screen.** On a device that other people can see, show something less personal than a full name.

**The minutes tick in silence.** `since` counts whole minutes on the device; `formatElapsed` writes them. It is not a
live region. For anything else, "in 1 h 55", pass `detail`. The minutes are not in server markup.

**Toggle `open`** instead of unmounting it, and it slides in and out. Under reduced motion it only fades.
