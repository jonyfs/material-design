# Rating

```tsx
<Rating value={4.6} count={212} />            // display
<Rating value={stars} onChange={setStars} />  // input
```

With no `onChange` it's a **display**: halves render, it isn't focusable, and it's announced as "4.6 out of 5, 212 reviews". With `onChange` it's a radio group of whole stars, driven by arrow keys.

Show `count` beside every displayed rating. A 5.0 from two reviews and from two thousand look identical without it.
