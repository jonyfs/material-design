Text shown to the eye that is announced differently, plus a screen-reader-only text.

```tsx
<SpokenText shown="13:05" spoken="one oh five PM" />
<ScreenReaderOnly>, payment required</ScreenReaderOnly>
```

`SpokenText` draws `shown` and exposes `spoken` once; the shown text is hidden from assistive technology. On native it is one accessible element with `accessibilityLabel`, and the shown text carries `accessibilityElementsHidden` and `importantForAccessibility="no-hide-descendants"`. On the web the shown text is `aria-hidden` and the spoken text sits in a visually hidden node, because `aria-label` on an inline element is not dependable. With no `spoken`, the text is exposed as it is. `ScreenReaderOnly` (alias `VisuallyHidden`) is a clipped 1dp box: nothing is visible, it takes no space and causes no layout shift. The props mapping is in `spokenMap.js` (unit tested).
