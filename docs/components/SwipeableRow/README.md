# SwipeableRow

```tsx
<SwipeableRow showMore actions={[
  {key: 'done', label: 'Done', icon: 'check', onPress: markDone},
  {key: 'cancel', label: 'Cancel', icon: 'close', destructive: true, onPress: confirmCancel},
]}>
  <AppointmentCard … />
</SwipeableRow>
```

**A swipe must never be the only way to an action.** Nothing shows a row can be swiped, and mice, keyboards and screen readers can't do it. Every action is also an accessibility action, and `showMore` adds a visible button — turn it on for any action that matters.

For `destructive`, run a confirmation in `onPress`. Swipe-to-delete with no second step is how people lose things by scrolling.

A flick opens or closes the row by its direction, even a short one; a slow drag opens it past half of the actions' width. Past the actions the row stretches a little. Under reduced motion it still follows the finger, then settles at once.
