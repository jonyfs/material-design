# Type

Text in a typescale role and a scheme color, both read from the theme, so a brand typeface, a dark scheme or an
inverse surface such as `HighlightCard` reaches it without extra props.

```tsx
<Type variant="headlineSmall" level={2}>Upcoming visits</Type>
<Type>Body large in onSurface, the defaults.</Type>
<Type variant="bodyMedium" color="onSurfaceVariant" numberOfLines={2}>{description}</Type>
<Type variant="labelLarge" color="onPrimary">On a primary surface</Type>
```

- `variant` names the typescale role, including the `…Emphasized` forms. It is not called `role` because React
  Native's `role` is the ARIA role, which still passes through.
- `color` is a role name. Pair an `on…` role with the surface it belongs to. A color outside the scheme goes in
  `style`, which wins over both `variant` and `color`.
- A `Type` inside another one keeps the outer role and color for whatever it does not set.
- `level` makes the text a heading. It is separate from `variant`: choose the level from the outline of the screen
  and the variant from how it should look. Screen readers on a device announce a heading without its level.
  A `role` or `accessibilityRole` passed with `level` is ignored.
- `numberOfLines` and the other React Native `Text` props pass through.
