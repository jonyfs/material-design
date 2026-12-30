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

## Today

The outlined day, `aria-current="date"` and, with no `value`, `month` or `year`, the first month shown and the focused
day come from the device's date. Pass `today` to use another: a business in another time zone, or a fixed clock in a
demo or a test. Pass `YYYY-MM-DD` for another zone, because a `Date` is read in the device's zone. A later change moves
the mark, not the month on screen. A string that does not start with a real date (`2026-13-05`, `2026-02-30`) is
ignored, and the device's date is used.

```tsx
<DatePicker today="2026-06-15" />
```

## Unavailable days

`isDayDisabled(date)` receives `YYYY-MM-DD`. Return a truthy value to disable the day; return a
string to also give the reason, which is appended to the day's accessible name. Disabled days are
drawn at the disabled emphasis and do not respond to presses.

## Typed entry and `onChange`

In `mode="input"` the selection follows the text. As soon as the text stops being a whole real date (the first
backspace, an impossible date, an empty field), `onChange` reports `{start: null, ...}`, so a form can disable Save. A
range keeps its `end`, and the heading shows it. Typing on does not report again until the text is a date (emptying the
field reports once more). Store what you are given: a parent that keeps its old date on `null`, or swaps in a default,
holds a day the field does not show.

```tsx
<DatePicker mode="input" value={date ?? undefined} onChange={(s) => setDate(s.start)} />
<Button disabled={!date} onPress={save}>Save</Button>
```

## Unavailable days, typed

`mode="input"` applies the same rule. A typed date that is blocked shows the reason as the field's error
(`labels.unavailable` when the function returns a value that is not a string) and `onChange` is not called, so
the selection is not changed by it. Editing by keystroke passes through partial text first, which has already
cleared the start; only text that goes straight from one date to a blocked one (paste, or overtyping a selection)
leaves the previous date selected, and OK confirms that one. An explicit `errorText` with `error` replaces the reason.
A refused entry keeps its error until the text is edited, a day is picked or `value` changes, even if
`isDayDisabled` would now allow the date, so `onChange` only follows what the user does. A date already selected stays
selected if it becomes blocked later; the field shows the reason, and the app decides what to do.
With `range`, typing edits the start only, so only the start is checked. A `value` passed by the parent is not checked. A typed date can fall in any month, so
`isDayDisabled` has to answer for dates outside the month on screen.

## Loading a month at a time

`onMonthChange(year, month)` is called when the user moves the calendar to another month, with the month
arrows or the keyboard. `month` is 0 to 11 (January is 0), the same as the `month` prop. It is not called on
mount, when the parent changes `value`, `month` or `year`, or when a date is typed: load the first month from
the values you pass in, or from today. If you pass `month` and `year` as state, update both.

```tsx
<DatePicker
  year={year}
  month={month}
  onMonthChange={(y, m) => { setYear(y); setMonth(m); loadAvailability(y, m); }}
  isDayDisabled={(d) => full.has(d) && 'fully booked'}
/>
```

## Selection state

A day button reports its state through `accessibilityState` on device and as `aria-pressed` on the
web. Not `aria-selected`: that attribute is not allowed on a button, and browsers drop it from the
accessibility tree, so the selected day would never be announced.

## Actions

The footer shows only the actions that have a handler: `onCancel` for Cancel, `onConfirm` (receives
the current selection) for OK. With neither, there is no footer — a picker whose selection applies
immediately should not show buttons that do nothing.

## Layout

The month grid and the weekday row are seven columns, each a seventh of the row (`14.2857%`), so seven
always fit from the first frame and at every width. On the full 360dp card the cell is 48dp; in a narrower
container it shrinks with the card (about 41dp at 360dp with 16dp of page padding) and stays 44dp tall.
A previous version took a pixel width from `onLayout`, which is wrong on the first frame, and forgot the
8dp padding of the two rows, so seven cells did not fit and the grid wrapped after six.
