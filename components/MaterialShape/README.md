# MaterialShape

The Material 3 Expressive shape library — ~35 named shapes, and real morphing between any two.

```tsx
<MaterialShape name="cookie6" size={80} />
<MaterialShape name="clover4" size={64}>{<img src="avatar.jpg" alt="" />}</MaterialShape>
<ShapeMorph from="circle" to="burst" trigger="hover" size={96} />
<ShapeMorph from="squircle" to="cookie9" progress={scrollProgress} />
```

Names: circle, square, squircle, slanted, arch, fan, semicircle, oval, pill, triangle, diamond,
pentagon, gem, sunny, verySunny, cookie4, cookie6, cookie7, cookie9, cookie12, clover4, clover8,
flower, burst, softBurst, boom, softBoom, puffy, puffyDiamond, ghostish, pixelCircle, pixelTriangle,
bun, heart, clamShell.

**Use a shape when it carries meaning** — a scallop for a reward, a burst for a highlight, a clover
for a profile crop. Reach for `ShapeMorph` on interaction (press, selection) or to signal an
ongoing process; do not morph decoratively on every element, which reads as noise.

For clipping arbitrary content use `shapeClipPath('cookie6')` directly in CSS.

**How this differs from Compose.** Compose morphs matched polygon vertices. Here each shape is a
polar radius function sampled to 128 points, so morphing is a lerp of those points — real geometric
interpolation. The shape families match the published library; the exact control points do not,
because Google has not published the polygon data.
