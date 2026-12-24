# Countdown · ElapsedTimer

```tsx
<Countdown endsAt={hold.expiresAt} duration={5 * 60_000}
  format={(t) => 'Held for you · ' + t} onExpired={releaseSlot} />

<ElapsedTimer since={appointment.startedAt} format={(m) => m + ' min in the chair'} />
```

**The visible clock ticks; the announced one doesn't.** A live region that changes every second talks
over everything a screen-reader user is trying to do. `Countdown` speaks at `announceAt` (default one
minute and ten seconds); `ElapsedTimer` every `announceEvery` minutes (default 5).

Use `Countdown` whenever something will be taken away — a held slot, an offer — so the client finds
out from the clock, not from an error on the last step. `onExpired` fires once.

**Other languages.** `format` covers the visible text and `announce` the remaining time. `labels`
replaces the rest of what is spoken: `timeUp`, `timeLeft` (the progress bar's name) and `elapsed` (the
count-up of `since` and of `ElapsedTimer`).

`ElapsedTimer` ticks every 30s and shows whole minutes; a seconds display on a chair timer is noise.
On device, keep the screen awake while it's mounted (`expo-keep-awake`).
