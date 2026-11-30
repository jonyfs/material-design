A compact, non-interactive label that states a status (scheduled, confirmed, cancelled, overdue) with a semantic tone and an optional leading icon.

```tsx
<StatusPill tone="warning" label="Overdue" icon="schedule" />
```

Tones are `neutral`, `success`, `warning`, `error` and `info`. Each draws only from a theme container role with its `on*Container` pair (`successContainer`, `warningContainer`, `infoContainer`, `errorContainer`, and `surfaceContainerHighest` for neutral), so contrast holds at every level. It is 24dp tall, has no press state, and the label wraps instead of truncating. The accessible name is the visible label, so the tone is never carried by colour alone. `accessibilityLabel` may add words ("Payment status: overdue") but is ignored when it does not contain the label. The icon is decorative. Role mapping and naming are in `statusTone.js` (unit tested).
