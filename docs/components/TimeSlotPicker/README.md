# TimeSlotPicker

```tsx
<TimeSlotPicker slots={slots} selected={start} onSelect={setStart}
  timeZone="America/Sao_Paulo" locale="pt-BR"
  labels={{morning: 'Manhã', afternoon: 'Tarde', evening: 'Noite', none: 'Sem horários'}} />
```

**Always pass the shop's `timeZone`.** Without it, times render in the device's zone, and a client
travelling sees the shop's slots shifted by their own offset — the bug every booking app ships once.

Send taken slots with `available: false` instead of filtering them out. Gaps the client can't see read
as "not offered", and they can't tell why 15:00 is missing.

Groups are Morning (<12h), Afternoon (<18h), Evening, in the shop's zone.
