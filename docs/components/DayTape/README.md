# DayTape

```tsx
<DayTape
  start="2026-12-23T09:00:00-03:00" end="2026-12-23T19:00:00-03:00"
  timeZone="America/Sao_Paulo" locale="en-US"
  spans={[
    {start: '2026-12-23T09:00:00-03:00', end: '2026-12-23T09:45:00-03:00', state: 'done'},
    {start: '2026-12-23T10:30:00-03:00', end: '2026-12-23T11:20:00-03:00', state: 'next'},
    {start: '2026-12-23T12:00:00-03:00', end: '2026-12-23T13:00:00-03:00', state: 'break'},
    {start: '2026-12-23T14:00:00-03:00', end: '2026-12-23T15:00:00-03:00', state: 'free'},
  ]}
/>
```

**A working day at a glance, to scale.** Text can say "2 of 8 done"; the tape also shows that the afternoon has a hole and
how big it is. It cannot be pressed. To open or move an event use `Calendar`; for instants with labels `TimelineChart`; for
tasks on their own rows `GanttChart`.

| State | Drawn as |
| --- | --- |
| `done` | low solid bar |
| `current` | solid accent bar, full height |
| `next` | solid accent bar, a little lower |
| `booked` | tinted box with an outline |
| `break` | empty dashed box |
| `free` | thin line |

The shapes differ, so the states can be told apart without colour. Time that no span covers stays blank.

**`timeZone` and `locale` are required.** The hours are those of the place, not of the device. A default would also differ
between a server and a browser. Pass each time with its offset or `Z`: a string without one is read in the device's zone.

**One image, one sentence.** The summary is built from `labels`; replace each part (a function of its times or count) or
the whole with `accessibilityLabel`. `formatTime` writes the times, for a scale such as "9h 12h 15h".

**The now line** moves once a minute, without animation, and is drawn only while the day is open. It is not in server markup.

On an `inverseSurface` pass `tone="inverse"`.
