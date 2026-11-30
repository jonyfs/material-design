# DatePicker

```tsx
<DatePicker value="2026-08-18" onChange={setDate} />
<DateRangePicker value="2026-08-10" rangeEnd="2026-08-18" onChange={setRange} />
<DatePicker mode="input" />
<DatePicker
  value="2026-10-02"
  locale="es"
  firstDayOfWeek={1}
  labels={{previousMonth: 'Mes anterior', nextMonth: 'Mes siguiente'}}
  isDayDisabled={(d) => closed.has(d) && 'sin horarios: cerrado'}
  onChange={setDate}
/>
```

The expressive treatment is in the shape: the selected day morphs from a circle toward the medium
radius, and a range paints as ONE continuous tonal band with only the ends rounded. The band is what
makes a span readable — two circles with nothing between them do not read as a range.

Offer `mode="input"` whenever the date is already known and would be typed (a birth date, an invoice
date). The calendar is for choosing from context, the input for entering a fact.

Pair it with `TimePicker` rather than building a combined control: Material keeps date and time
separate because the two are chosen differently.

## Language and calendar

- `locale` (BCP 47) formats the month and year, the weekday initials, the selected-date heading and
  each day's accessible name, which is the date in full ("Friday, October 2, 2026"). Without it the
  runtime's default locale is used.
- `firstDayOfWeek` is `0` for Sunday, `1` for Monday. It reorders the initials and shifts the leading
  blanks. The locale does not imply it: pass what the app decided.
- `labels` replaces the words that are not dates (card name, empty heading, month navigation, entry
  toggle, input label and placeholder, Cancel and OK). Defaults are English.
- `value` and `rangeEnd` take `YYYY-MM-DD` or a `Date`, read as a local civil day. A string is never
  handed to `new Date()`, which would read it as midnight UTC — the previous day west of Greenwich.

## Unavailable days

`isDayDisabled(date)` receives `YYYY-MM-DD`. Return a truthy value to disable the day; return a
string to also give the reason, which is appended to the day's accessible name. Disabled days are
drawn at the disabled emphasis and do not respond to presses.

## Selection state

A day button reports its state through `accessibilityState` on device and as `aria-pressed` on the
web. Not `aria-selected`: that attribute is not allowed on a button, and browsers drop it from the
accessibility tree, so the selected day would never be announced.

## Actions

The footer shows only the actions that have a handler: `onCancel` for Cancel, `onConfirm` (receives
the current selection) for OK. With neither, there is no footer — a picker whose selection applies
immediately should not show buttons that do nothing.

## Layout

The month grid and the weekday row are seven columns of one cell width, `(min(card, 360) - 24) / 7`: 48dp
on the full 360dp card, 42dp on a 320dp one (the cells stay 44dp tall). They add no padding of their own.
A previous version took the card padding off the cell width but kept 8dp of row padding, so seven cells did
not fit and the grid wrapped after six while the weekday row clipped.
