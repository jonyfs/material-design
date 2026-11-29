# StaffPicker

```tsx
<StaffPicker staff={team} selected={who} onSelect={setWho} lastStaffId={client.lastBarberId} />
```

`null` is **Anyone available**, and it's first and the default: most clients don't mind, and forcing a
choice costs them the earliest slot.

`lastStaffId` labels that person "Your last" without moving them. A list that reorders itself breaks the
habit of finding someone in the same place.

Professionals who are off stay visible and disabled with the reason in `unavailable` ("Off today").
