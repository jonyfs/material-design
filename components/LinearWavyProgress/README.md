Progress with a wave in the active track — Expressive's replacement for the flat bar and the spinning arc.

```tsx
<LinearWavyProgress value={0.4} />
<LinearWavyProgress />
<CircularWavyProgress value={0.65} />
<CircularWavyProgress size={40} />
```

The wave flattens as the value approaches 1, so "nearly done" is legible without reading the number. Amplitude 3px / wavelength 26px suits a 4px track; raise both together if you scale the thickness. Paths are generated from the wave equation, so nothing is hand-drawn.
