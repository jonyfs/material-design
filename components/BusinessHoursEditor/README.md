# BusinessHoursEditor

```tsx
<BusinessHoursEditor value={hours} onChange={setHours}
  weekdays={['Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado', 'Domingo']}
  labels={{closed: 'Fechado', addBreak: 'Adicionar intervalo', copy: 'Copiar para dias úteis'}} />
```

A day is a list of **intervals**, so a lunch break is "09:00–12:00, 13:30–19:00" — the same shape your
slot search needs. Don't model it as one pair plus a break field.

Set Monday, then **Copy to weekdays** fills Tuesday–Friday. Saturday and Sunday are left alone.

Run `validateDay` on the server too: an interval that ends before it starts, or overlaps the previous one,
is flagged on its own row in words, and the same rule should reject it on save.

Times are 24h `HH:MM` in the shop's own time zone.
