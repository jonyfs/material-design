# Select

```tsx
<Select
  label="Country"
  value={country}
  options={[{label: 'Brazil', value: 'br'}, {label: 'Portugal', value: 'pt'}]}
  onChange={setCountry}
/>
```

The field looks like a TextField; tapping it opens the menu. The menu renders inline below the field,
because RN has no portal in the base library — so if the Select sits inside a container with
`overflow: 'hidden'`, the menu is clipped. For that case, use a Modal-backed menu in your app.

For 2–5 options that all fit on screen, radios are more scannable. Select earns its place at six or
more.

## Localisation

The only built-in word is the empty-state text, `placeholder` (default `Select`). Pass your own
translation; `label`, `supporting` and `errorText` are always yours.

## Accessibility

- The trigger's accessible name is the label, then the chosen value (the placeholder while nothing is
  chosen), then the error text: `Service, Coloring`. The visible text stays inside the name.
- The trigger reports `aria-expanded` and `aria-haspopup="listbox"`; the menu is a `listbox` of `option`s
  with `aria-selected`. The chosen option also shows a check icon, so state is not colour alone.
- Closing takes effect at once: while the menu fades out it takes no press or focus and is hidden from assistive technology.
- Android's hardware back closes an open menu first, then the Dialog or sheet around it.
- An error that appears is announced (live region on Android and the web, spoken on iOS).
- Items are at least 48dp tall and grow with the text.
- Keyboard: Enter, Space, Down or Up opens with focus on the chosen option, scrolled into view; Up, Down, Home, End move (the menu's list scrolls; the page or a Dialog moves only, and only as far as needed, when the focused option would be out of sight); a letter jumps
  to the next label that starts with it (the same letter again cycles through the matches; arrows reset it); Enter or Space picks; Escape and a tap outside close the menu and
  focus returns to the trigger (a tap on another control keeps focus on that control); Tab closes it and moves
  on to the next control after the trigger.
