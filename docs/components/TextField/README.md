# TextField

```tsx
<TextField label="Full name" value={name} onChangeText={setName} supporting="As on your ID" />
<TextField variant="outlined" label="Email" keyboardType="email-address" />
<TextField label="Password" secureTextEntry error errorText="Too short" />
```

The label floats when the field is focused OR has a value — the M3 rule. It travels on a short spring, on
every platform; a field that mounts with a value has its label up from the start. With reduced motion the
label crossfades between its two places instead of travelling, and its colour still fades.

`TextInput` comes from the seam: a real DOM input in the browser preview, the platform TextInput on
device. Pass `keyboardType` and `secureTextEntry` through; they are no-ops on the web but real on the
phone, which is the whole reason to set them.

Error state needs both `error` and `errorText` — the boolean recolours, the text explains. One
without the other is half a message. An error that appears while the field is on screen is announced
(live region on Android and the web, spoken on iOS); one that is there from the start is not.

On Android and the web, `supporting` sits in the same polite live region, so every change to it is
announced. Text that you update on each keystroke (`12 characters left`) is read each time. For a
character count use `maxLength`: its counter is outside the live region.
