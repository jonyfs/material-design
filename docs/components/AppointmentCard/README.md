# AppointmentCard

```tsx
<AppointmentCard start={a.startsAt} minutes={45} client={{name: 'Rafael Costa'}}
  services={['Cut', 'Beard']} staff="Lucas" status="inService"
  timeZone="America/Sao_Paulo" locale="pt-BR" onPress={open} />
```

`status` sets the whole hierarchy, so set it truthfully:
`inService` is the loudest (primary container) — there should be at most one per chair. `done`,
`noShow` and `cancelled` go quiet; the last two are struck through so they stay countable without
competing with live work.

**Omit `price` for roles that may not see money.** Don't pass it and hide it — there should be nothing
to un-hide.

The accessible name reads the whole row in order: time range, client, services, barber, status, price.

Below 360dp of its own width the card stacks time, client, services, staff, status and price, one line each, and drops the avatar. It returns to the row from 384dp, so a scrollbar that comes and goes cannot make it flip. The card stretches to the width its parent offers; in a row parent or a horizontal scroller there is none to take, so give it a width.
