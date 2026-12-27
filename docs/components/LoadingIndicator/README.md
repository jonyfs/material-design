The Expressive loading indicator: a shape that morphs and rotates, for an indeterminate wait in a contained space.

```tsx
<LoadingIndicator />
<LoadingIndicator contained size={32} />
```

It morphs through a cycle of cookie, clover and burst shapes, one step every 650ms with a hold between them, while the whole shape turns once in 4.7 seconds. React does not render while it runs. Under reduced motion it neither morphs nor turns: the first shape fades slowly, so it still reads as working. Server-rendered HTML follows the operating system setting before hydration, but not a value forced with `globalThis.__mdReducedMotion`; on device, the first mount before `AccessibilityInfo` answers can still turn (not device-verified). Prefer CircularWavyProgress when you can report a real percentage.
