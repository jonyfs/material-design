# DataReadout

```tsx
<DataReadout label="Latency" value={12.4} unit="ms" live trend={{direction: 'down', label: '8% vs 1h'}} />
<DataReadout label="Nodes" value={1284} size="lg" accent="tertiary" />
```

Requires the `[data-theme="futurist"]` scope.

Tabular figures are the reason this exists: without them each digit has its own width, so a ticking
value jitters sideways and stops being readable. That is the failure mode this component prevents.

Use `live` for values that actually change. On a static number it is animation for its own sake.

Trend arrows are glyphs (▲ ▼), never emoji.
