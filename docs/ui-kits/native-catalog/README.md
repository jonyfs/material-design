# Material catalog — native UI kit

The Material 3 Expressive catalogue as a phone app. Three destinations, a drill-down, and a theme
picker that re-tints the whole app live.

This is the kit the library's target platform needed. The other two kits (`catalog/`, `themes/`) are
web surfaces — a desktop docs site and a gallery — recreated from the source repo, which is web-only.
Neither shows the components doing the job they were written for.

## Screens

| Screen | What it exercises |
|---|---|
| **Components** | Search bar, grouped cards, list rows with drill-down, top app bar |
| **Detail** | One demo per component family — 18 of them, reached by tapping a row |
| **Themes** | All 101 palette schemes as swatch tiles, plus the dark toggle |
| **Settings** | Shape-clipped avatar, switch rows, section headers |

The bottom `NavigationBar` persists through the drill-down, because a component detail is a level
inside the Components tab, not a fourth destination.

## The theme picker is the point

Tapping a brand re-tints every screen, including the one you are standing on. Nothing about that is
free in React Native: there is no cascade, so each component reads `useTheme()` and applies the value
itself. If a component ever hard-codes a colour, this screen is where it shows.

## Reading the theme from a plain script

The compiler only exposes capitalised exports on the window namespace, so `useTheme` — correctly named
for a hook — is unreachable here. These files read the context directly:

```js
const useTheme = () => React.useContext(NS.ThemeContext) || {};
```

## One trap this kit walks into, twice

The theme typescale carries `lineHeight` as a **number**, which is dp and what React Native wants.
Spread into a plain DOM element, React leaves it unitless and CSS reads it as a *multiplier* — so
`{fontSize: 12, lineHeight: 20}` becomes a 240px line box. The seam's `Text` handles this; a raw
`<span>` does not. `Screens.jsx` passes every typescale through a `type()` converter for that reason.

The same defect, in its React Native form, is in the readme's defect table.
