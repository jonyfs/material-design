# TimeSlotPicker

```tsx
<TimeSlotPicker slots={slots} selected={start} onSelect={setStart}
  timeZone="America/Sao_Paulo" locale="pt-BR"
  labels={{group: 'Horário', morning: 'Manhã', afternoon: 'Tarde', evening: 'Noite', none: 'Sem horários'}} />
```

**Always pass the shop's `timeZone`.** Without it, times render in the device's zone, and a client
travelling sees the shop's slots shifted by their own offset — the bug every booking app ships once.

Send taken slots with `available: false` instead of filtering them out. Gaps the client can't see read
as "not offered", and they can't tell why 15:00 is missing.

Groups are Morning (<12h), Afternoon (<18h), Evening, in the shop's zone.

The three parts of the day share one selection, so the picker is one radio group named by `labels.group`
("Start time"), with each part a labelled group inside it. It is one Tab stop: Tab enters on the chosen time,
or the first free one, arrows move through every free time across the headings and select it, and Tab leaves.

**Footers.** `renderFooter(part)` draws under Morning, Afternoon or Evening ("Evening is full. Join the waiting list"),
after the times and still inside the one radio group. A part with no slots at all is not drawn, so it has no footer.

**Taken times.** With `onPressTaken` a taken time is a button instead of a disabled radio: the arrows reach it, Space,
Enter or a press call `onPressTaken(start)`, and it is never shown or announced as chosen. Its name ends with
`labels.taken` and `labels.takenAction` (default "notify me"; set it to
what your app does). A part of the day with nothing free then shows its times under the
`labels.none` line.

**Pending.** Set `pending: true` on a slot while the server is holding it. A pulsing bar is laid over the slot (nothing
moves), and the time is announced as `labels.pending`, `aria-busy` and disabled, though it stays focusable. Neither a press nor the arrows call `onSelect`
for a pending time, chosen or not. Pending wins over `available: false`: a slot the server already holds for this user is
not shown or announced as taken, and never calls `onPressTaken`.

**Costly choices.** When choosing reserves something, pass `selectionMode="manual"`: arrows only move focus, and Space,
Enter or a press selects. The default, `follow`, selects as the arrows move, as radios do.
