# ChipInput

```tsx
<ChipInput label="Invite" value={emails} onChange={setEmails}
  validate={(e) => /.+@.+\..+/.test(e)} max={10} />
```

Enter or comma commits; pasting "a, b, c" makes three chips; duplicates are ignored.

Backspace on an empty field **selects** the last chip first and removes it on the second press, so one stray key doesn't delete a recipient.

With `validate`, a bad value stays as an error-coloured chip instead of vanishing, so the user can see it and fix it.

On Android and the web, the supporting line is a polite live region, so every change to it is
announced, whether it is `supporting`, `errorText` or `invalidText`. If you rewrite `supporting` as
tags are added, each rewrite is read. For a tag count use `max`: its counter is outside the live region.

For picking from a known list, use `Autocomplete` or filter `Chip`s instead.

## Localisation

Every built-in phrase is a prop: `label` (default `Tags`), `placeholder` (default `Type and press
Enter`), `invalidText` (default `Fix the highlighted entries`) and `removeLabel` (the remove button's
name, a string or a function of the tag, default `Remove <tag>`).
