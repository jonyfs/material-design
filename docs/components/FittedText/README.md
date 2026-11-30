Single-line text that steps down the type scale before it truncates.

```tsx
<FittedText roles={['displaySmall', 'headlineLarge', 'headlineMedium']} minRole="headlineMedium">
  {total}
</FittedText>
```

Each role of the ladder (default `displaySmall`, `headlineLarge`, `headlineMedium`, `headlineSmall`, `titleLarge`) is measured once with `onLayout` in a hidden, non-wrapping copy; the first role whose width fits the container is drawn. If none fits, the last role is used and the text ends with an ellipsis. `minRole` ends the ladder early (inclusive). Because the real text is measured, the system font scale is honoured: a larger font picks a smaller role. `fontScale` multiplies the type scale on top of that for the web and for stories; leave it at 1 on a device. The visible text stays at opacity 0 until a role is chosen, so there is no flash of the largest size. Assistive technology reads one text node; the full string stays in the DOM when truncated. The choice is the pure `pickRole` in `fitRole.js` (unit tested).
