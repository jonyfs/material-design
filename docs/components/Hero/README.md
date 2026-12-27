# Hero

```tsx
<Hero kind="collage" shapes={['cookie9', 'clover4', 'burst', 'arch', 'sunny']}>
  <Text accessibilityRole="header" style={[typescale.headlineMedium, {color: colors.onPrimaryContainer}]}>Northwind</Text>
</Hero>
```

**The opening area of a brand:** a tonal container, generated art behind and your content at the bottom. No photo and no
external file. It opens a screen; for the one thing that matters now use `HighlightCard`.

| `kind` | Art |
| --- | --- |
| `masthead` | Tilted stripes and one shape |
| `numerals` | A gradient and three shapes |
| `monogram` | Double rules above and below; `shapes` is not used |
| `greeting` | Four shapes toward one corner |
| `shelf` | A fine grid, a line drawing and two shapes |
| `collage` | Five scattered shapes |

The art takes its colours from the theme, so wrap the brand in a `ThemeProvider` with its seed colour. Color your own
content with `onPrimaryContainer`; in a dark theme the art is dimmed to keep that text readable. The art is hidden from assistive tech.
