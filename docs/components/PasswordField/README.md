# PasswordField

```tsx
<PasswordField mode="current" value={pw} onChangeText={setPw} />   // sign in
<PasswordField mode="new" value={pw} onChangeText={setPw} />       // sign up
```

**`mode` is the prop that matters.** `new` shows the meter and rules and sets `new-password`, which makes password managers offer to generate one. `current` hides both and sets `current-password` so the saved one fills.

Don't show rules on sign-in: they're noise for the owner and a hint for someone guessing.

Pass your own `rules` to match your backend; the meter scores length and variety regardless.

The show/hide toggle is a disclosure, so it reports `expanded` (not `checked`) in its accessibility state. Pass `labels` to translate the toggle names and the four strength words.
