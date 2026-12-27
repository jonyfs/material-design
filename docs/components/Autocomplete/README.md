# Autocomplete

```tsx
<Autocomplete
  label="Client"
  value={q}
  onChangeText={setQ}
  options={clients.map((c) => ({label: c.name, value: c.id, supporting: c.phone}))}
  onSelect={(o) => pick(o.value)}
/>
```

**When:** too many options to scroll (people, cities, SKUs), or free text is a valid answer. Under ~7
fixed options use `Select`, which shows them all at once. Under ~4, a `SegmentedButton` or radios.

**Keyboard:** ↓/↑ move the highlight, Enter commits, Escape closes and keeps the text, Tab leaves. Focus
stays in the field the whole time — the highlight travels via `aria-activedescendant` — so typing keeps
working while an option is highlighted. A choice, Escape and the clear button leave it there too, and a click on the
field opens a closed list again. If new options arrive under the same text, the highlight follows its option, or goes if the option is no longer there.

Matching ignores case and accents ("sao" finds "São Paulo"), ranks prefix matches above substring
matches, and bolds the matched run so the user can see why each row is there.

`freeSolo={false}` when the answer must be one of the options. For a server-side search, pass `filter`
and return the server's results; keep `minChars` at 2 or more so you don't query on every first letter.

The result count is announced politely as it changes. Without it, a screen-reader user typing gets no
signal that anything happened.

On a device, give a `ScrollView` around the field `keyboardShouldPersistTaps="handled"`. With the default, that
scroll view takes the first tap on an option to dismiss the keyboard, and nothing is chosen.

Android's hardware back closes a shown list first, then the Dialog or sheet around the field. While the list
fades out it keeps the rows it last showed, takes no press and is hidden from assistive technology.
