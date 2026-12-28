# StaffPicker

```tsx
<StaffPicker staff={team} selected={who} onSelect={setWho} lastStaffId={client.lastBarberId} />
```

`null` is **Anyone available**, and it's first and the default: most clients don't mind, and forcing a
choice costs them the earliest slot.

`lastStaffId` labels that person "Your last" without moving them. A list that reorders itself breaks the
habit of finding someone in the same place.

Professionals who are off stay visible and disabled with the reason in `unavailable` ("Off today").

## Without "Anyone"

```tsx
<StaffPicker staff={team} selected={who} onSelect={setWho} allowAny={false} />
```

Use `allowAny={false}` when a person has to be picked first, for example when each professional has their
own services and prices. The group then holds only the staff, and `selected={null}` means nobody is picked
yet: no one is checked, nothing is chosen on the client's behalf, and `onSelect` is never called with
`null`. `anyLabel` and `labels.firstFree` have no effect.

The radio group is named by `labels.group` ("Professionals"). The tab stop is the selected person, or the first available one. If everyone is unavailable no one can
take focus, so say why next to the picker and offer another day. A row too wide for its container then
takes focus itself, so it can still be scrolled by keyboard.
