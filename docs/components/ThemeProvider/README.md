# ThemeProvider

Wrap the app once; every component below reads the resolved theme through `useTheme()`.

```jsx
import {ThemeProvider, useTheme} from './native/theme/ThemeProvider.jsx';

<ThemeProvider theme="periwinkle">
  <App />
</ThemeProvider>
```

Omit `theme` for the baseline M3 scheme; omit `mode` to follow the OS setting. Pin with
`mode="dark"` when the app has its own toggle.

```jsx
function Panel() {
  const {colors, shape, typescale} = useTheme();
  return (
    <View style={{backgroundColor: colors.surfaceContainer, borderRadius: shape.extraLarge, padding: 16}}>
      <Text style={{...typescale.titleMedium, color: colors.onSurface}}>Connected</Text>
    </View>
  );
}
```

**Why every component must call `useTheme()`.** On the web a component can be theme-agnostic and
just write `var(--md-sys-color-primary)` — the cascade resolves it. RN has no cascade and no custom
properties, so a colour has to be read from context and applied as a value. That is why the
components here split static layout into `StyleSheet.create` and pass colour inline: the layout is
constant, the colour is not.

## Shape and type for a subtree

```jsx
const SHAPE = {medium: 4, large: 8};
const TYPESCALE = {titleLarge: {fontFamily: 'Acme-Display', fontWeight: '700'}};

<ThemeProvider theme="periwinkle" shape={SHAPE} typescale={TYPESCALE}>
  <BrandArea />
</ThemeProvider>
```

`shape` replaces the corner steps it names. `typescale` is merged into each role it names, so the
size and line height you leave out stay. Both apply to one provider: a nested `ThemeProvider` that
leaves them out has the library's values, not the outer ones, as with `theme` and `variant`.

A component follows these only where it reads `useTheme()`. A radius or text size written into a
component stays as it is. Chart y-axis gutters, label thinning and label rows are measured with the
provider's `labelSmall`, as are the axis names of `QuadrantChart` and a `textTransform: 'uppercase'`;
other fixed boxes inside charts are still sized for the default one. Declare
the objects outside the render, or memoise them: a new object on every render re-renders the whole
subtree.

All 101 palette slugs from the web side are available, both modes. `themeGroups` in
`native/theme/themes.js` gives them grouped for a picker.
