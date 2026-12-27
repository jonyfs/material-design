# WeekStrip

```tsx
<WeekStrip days={next14} selected={day} onSelect={setDay} locale="pt-BR" />
```

For booking this week or next. A month grid costs a screen to answer "Thursday?"; use `DatePicker`
only when the date can be months out.

Pass `availability` per day. Each value has its own mark and its own words in the accessible name:

| Value | Mark | Said after the date |
| --- | --- | --- |
| `open` (or none given) | dot | nothing |
| `few` | tertiary dot (worth booking now) | "few times left" |
| `full` | faint dot | "fully booked" |
| `closed` | no mark, day disabled | "closed" |
| `none` | dash | "nothing available" |
| `unknown` | ring | "availability unknown" |

`labels` replaces those words, for example `labels={{full: 'complet'}}`; a missing one stays English.
`caption` puts a short text such as "4 free" under the number and adds it to the name.

**Keep closed days in the list.** Dropping Sunday makes the week six columns and moves every day the user
has learned the position of. A closed day with `selectable: true` can be chosen, so the app can say why it is
closed or offer a waiting list; its number is struck through.

`layout="scroll"` (default) draws 56dp days and scrolls the chosen one into view, on mount and when `selected`
changes. `layout="fit"` shares the width instead and is meant for up to seven days: in a 320dp window all seven
show, narrower than 48dp but at least 48dp tall, and large text wraps them onto more rows rather than cutting it.
