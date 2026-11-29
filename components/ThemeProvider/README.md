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

All 101 palette slugs from the web side are available, both modes. `themeGroups` in
`native/theme/themes.js` gives them grouped for a picker.
