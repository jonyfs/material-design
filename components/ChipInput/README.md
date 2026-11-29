# ChipInput

```tsx
<ChipInput label="Invite" value={emails} onChange={setEmails}
  validate={(e) => /.+@.+\..+/.test(e)} max={10} />
```

Enter or comma commits; pasting "a, b, c" makes three chips; duplicates are ignored.

Backspace on an empty field **selects** the last chip first and removes it on the second press, so one stray key doesn't delete a recipient.

With `validate`, a bad value stays as an error-coloured chip instead of vanishing, so the user can see it and fix it.

For picking from a known list, use `Autocomplete` or filter `Chip`s instead.
