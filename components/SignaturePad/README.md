# SignaturePad

```tsx
<SignaturePad label="Client signature" onChange={setSig} onTypeInstead={() => setTyped(true)} />
```

`onChange` gives the strokes as **one SVG path string**. Store it as text; render it back with
`<Path d={sig} />` at any size, or rasterise on the server. No view-shot module needed.

**Always keep `allowTyped`.** Not everyone can draw a signature — the typed-name path is the accessible
alternative, so the canvas must never be the only way through the form.

Give it at least 160dp of height on a phone. Short pads produce cramped, unrecognisable signatures.
