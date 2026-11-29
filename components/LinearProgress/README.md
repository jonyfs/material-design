# LinearProgress

```tsx
<LinearProgress value={0.6} />
<LinearProgress indeterminate />
```

Determinate is a plain width. Indeterminate is an Animated loop translating a bar across the track —
transform-based, so it runs on the native driver on device. Use determinate whenever you know the
fraction; an indeterminate bar for a knowable task reads as "stuck".
