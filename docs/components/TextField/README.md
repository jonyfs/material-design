# TextField

```tsx
<TextField label="Full name" value={name} onChangeText={setName} supporting="As on your ID" />
<TextField variant="outlined" label="Email" keyboardType="email-address" />
<TextField label="Password" secureTextEntry error errorText="Too short" />
```

The label floats when the field is focused OR has a value — the M3 rule — and it is a plain
conditional here because RN has no cascade to key off `:focus-within` and no `transition` property.

`TextInput` comes from the seam: a real DOM input in the browser preview, the platform TextInput on
device. Pass `keyboardType` and `secureTextEntry` through; they are no-ops on the web but real on the
phone, which is the whole reason to set them.

Error state needs both `error` and `errorText` — the boolean recolours, the text explains. One
without the other is half a message. An error that appears while the field is on screen is announced
(live region on Android and the web, spoken on iOS); one that is there from the start is not.
