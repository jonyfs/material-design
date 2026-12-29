# ServiceSelect

```tsx
<ServiceSelect services={menu} selected={ids} onChange={setIds} currency="BRL" locale="pt-BR" />
```

The footer total — services, duration, price — is the reason to use this over a list of checkboxes. The
client sees "75 min · R$ 110" before choosing a time, and the same minutes are what the slot search
needs.

Set `priceFrom: true` on anything whose price depends on hair length or extras. It renders "from R$ 40"
in the row and the total. Showing a starting price as fixed is how a shop ends up arguing at the till.

`multiple={false}` for single-service flows (a quick re-book).

Prices keep the currency's own decimals. They are dropped only when every price in the list is whole.
`formatPrice`, `formatDuration` and `labels` (`from`, `count`, `maxReached`) replace all the built-in
wording.

A service with `disabled: true` shows `disabledReason` and cannot be toggled; with `multiple` an already
chosen one stays chosen, and a single choice moves to whichever other row is picked. `max` limits a multiple selection: at the limit the other rows are disabled and the limit is
announced, and chosen rows can still be removed. The announcement follows a change of `selected` or
`max`. A change of `services` alone is not announced, also when it brings the list to the limit: opening, loading
(at once or in pages) and filtering.

Only chosen services that are in `services` count towards `max`, so deleted services cannot lock every row. If you
filter `services` (by category or search, say), the ids you filter out stop counting and `selected` can end up longer
than `max`. Callers who filter must handle that: before submitting, count the chosen ids that exist in your full,
unfiltered list of services.

```tsx
<ServiceSelect services={menu} selected={ids} onChange={setIds} max={3} />
```
