# Crest

```tsx
<Crest code="NW" seed="#6750A4" shapes={['cookie9', 'clover4']} size={48} />
```

**The mark of a brand:** one of its shapes in its seed colour, with a short code. Use it where several brands are listed
(shops, workspaces, teams), before any of their themes is applied. For a person use `Avatar`.

The code is black or white, whichever contrasts more with `seed` (4.5:1 or more), which takes hex, `rgb()`, `rgba()` or a CSS colour name. `shapeIndex` picks another of the
brand's shapes and wraps around the list.

It is hidden from assistive tech, because the name is normally written beside it. Alone, give it an `accessibilityLabel`.
