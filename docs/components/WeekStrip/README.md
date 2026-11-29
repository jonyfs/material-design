# WeekStrip

```tsx
<WeekStrip days={next14} selected={day} onSelect={setDay} locale="pt-BR" />
```

For booking this week or next. A month grid costs a screen to answer "Thursday?"; use `DatePicker`
only when the date can be months out.

Pass `availability` per day: `open`, `few` (tertiary dot — worth booking now), `full`, `closed`.
**Keep closed days in the list.** Dropping Sunday makes the week six columns and moves every day the user
has learned the position of.
