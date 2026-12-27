# OTPInput

```tsx
<OTPInput
  length={6}
  value={code}
  onChangeText={setCode}
  onComplete={verify}
  error={wrong}
  errorText="That code didn't match. Check the latest message."
  autoFocus
/>
```

**Submit in `onComplete`,** don't add a Verify button. A complete code is a code the user meant to send.

It's one input drawn as cells, so **paste and SMS autofill just work**: the platform offers the code from
Messages and fills all six at once. If you ever see a version that hops focus between separate boxes,
that's the one that breaks paste.

A pasted sentence works too for digit codes: `Your 2-step code is 482 915` fills `482915`: the first run of exactly
`length` digits wins over the other numbers in the text.

Six-digit codes are drawn 3 + 3, and eight-digit 4 + 4, because that's how people read a code off a
screen. It's spacing, not a hyphen, so nothing extra lands in `value`.

Clear `error` when the user starts typing again. The cells stop shouting on the next keystroke.

Use `alphanumeric` for email codes with letters; `secure` when the code is shown over someone's shoulder.
The field is then a password field too, so a screen reader does not read the code aloud; the numeric keyboard and the
one-time-code autofill hints stay.
