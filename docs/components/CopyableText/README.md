A read-only value with a copy button that confirms in a live region.

```tsx
<CopyableText label="Support ID" value={id} onCopy={(v) => Clipboard.setStringAsync(v)} />
```

Props: `value`, `label`, `copyLabel` (default "Copy"), `copiedLabel` (default "Copied"), `failedLabel` (default "Could not copy"), `onCopy`. The component first tries the web clipboard (async API, then `execCommand`), then calls `onCopy(value)`, which is where a device app copies (React Native has no clipboard) or shows a snackbar. `onCopy` returning false or throwing is a failure and returning true is a success; returning nothing counts as a success only when the web copy did not fail (on a device no web copy is attempted, so the callback is trusted). With no `onCopy` only a working web clipboard counts. A failure announces `failedLabel` instead of a false "Copied". One polite status region is mounted from the first render and holds the message for three seconds. The button is 48dp, named "Copy Support ID" (the verb plus the label), and its icon becomes a check on success. The value and the button wrap: the button drops below a long value or a large font, and an unbroken value breaks anywhere. Defaults are English; pass the three labels to localise. Clipboard and wording logic is in `clipboard.js` (unit tested).
