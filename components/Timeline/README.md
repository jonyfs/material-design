# Timeline

```tsx
<Timeline events={[
  {key: 'b', title: 'Booked', time: '09:12', status: 'done', icon: 'check'},
  {key: 'c', title: 'Confirmed by SMS', time: '09:13', status: 'done', icon: 'check'},
  {key: 'a', title: 'In the chair', time: '14:05', status: 'current'},
  {key: 'p', title: 'Payment', status: 'upcoming'},
]} />
```

For events in order where the text matters. For spans on a time axis, use `TimelineChart`.

Keep **one** `current` event — it's where the eye lands. Use `error` with a `body` that says what failed.
