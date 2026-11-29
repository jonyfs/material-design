# ExpressiveTextField

```tsx
<ExpressiveTextField label="Full name" supporting="As it appears on your ID" />
<ExpressiveTextField label="Email" labelPosition="above" tone="plain" />
<ExpressiveTextField label="Amount" labelPosition="cutout" leading={<Icon name="attach_money" />} />
```

Two upstream changes are props here: `shape="rounded"` (the expressive large radius, the default)
and `tone="tonal"` (a container colour, so the field reads as filled).

Label positions replace the deprecated Attached API. `above` for dense forms and best screen-reader
behaviour; `inside` for the familiar floating label; `cutout` to notch an outline.

Supporting text says what is required, error text names the constraint. Neither apologises.
