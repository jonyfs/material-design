# CircularProgress

```tsx
<CircularProgress indeterminate />
<CircularProgress indeterminate size={24} strokeWidth={3} />
```

The spinner is dependency-free and correct. The **determinate arc is one of the few things that
genuinely require a drawing library in React Native** — RN cannot stroke a partial ring without
react-native-svg or Skia — so determinate mode falls back to the spinner with a console note unless
you pass `renderArc` to wire an SVG circle with `strokeDashoffset`. For a determinate value with no
drawing library, `LinearProgress` is the honest choice.
