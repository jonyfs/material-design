The Expressive loading indicator: a shape that morphs and rotates, for an indeterminate wait in a contained space.

```tsx
<LoadingIndicator />
<LoadingIndicator contained size={32} />
```

Real M3 Expressive morphs through seven shapes from the Expressive shape library. CSS can only morph border-radius, so this cycles radius and rotation — for the full morph you need Compose or SVG path interpolation. Prefer CircularWavyProgress when you can report a real percentage.
