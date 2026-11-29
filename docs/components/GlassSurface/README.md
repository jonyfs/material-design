# GlassSurface

```tsx
<GlassSurface float><h3>Network</h3><p>Quantum link stable.</p></GlassSurface>
<GlassSurface prism layer={1}>…</GlassSurface>
<GlassSurface layer={2}>…</GlassSurface>
```

Requires the `[data-theme="futurist"]` scope.

**Only over a dark, busy backdrop.** Glass over a flat colour looks like a mistake — there is
nothing to refract. Over a gradient, an image, or a glowing element it does the job.

The opaque scrim under the tint is not optional and not decorative: it is what makes contrast
testable. If you override the background, keep a floor.

Stack at most three layers. Beyond that the blur compounds and the deepest panel turns to mud.
