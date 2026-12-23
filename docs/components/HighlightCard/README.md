# HighlightCard

```tsx
<HighlightCard
  overline="Next" meta="in 12 min" headline="10:30" title="Alex Morgan" supporting={['Cut and beard, 50 min']}
  footer={['2 of 8 done, 5 later']}
  actions={[{label: 'Arrived', icon: 'check', onPress: arrive}, {label: 'Open the day', onPress: openDay}]}>
  <DayProgress />
</HighlightCard>
```

**The one thing that matters now, and only one per screen.** It stands out by its surface: `inverseSurface` with
`inverseOnSurface` text and `inversePrimary` as the only accent. For anything else use `Card`.

**It changes state by changing its words.** Next, arrived, in progress, nothing left: the same card, with another overline,
`meta` and action. Give the first action the default `filled`, or `outlined` when nothing is urgent.

**What you put inside fits the surface.** Children and a node in `meta` read a theme whose roles answer from the inverse
ones, so a `Countdown` or a `LinearProgress` needs no extra prop. Status colours have no inverse: say a warning in words.
Your own child components get the same roles from `useTheme()`.

**The accent is readable.** M3 asks 3:1 of `inversePrimary` on `inverseSurface`. Where small text would be under 4.5:1, on
the card, on a filled field in it or on a container such as a `Banner`, the accent moves towards the text colour until it
passes. At standard contrast that is every dark theme of the catalogue and about a third of the light ones. The baseline
light theme keeps `inversePrimary`, and so does every theme at high contrast. At reduced contrast the text colour itself
can be under 4.5:1, and the accent becomes the text colour.

**`headline` is one line** and steps down the type scale before it is cut: a time or an amount, not a sentence.

**`loading`** draws still placeholders as high as an overline, a headline, a title, one supporting line and one
action, with the headline at its largest size. The card is `aria-busy` meanwhile. It takes its buttons away, so when "Try again" starts a load, move the focus yourself.

The card is not a live region. A text in `meta` that ticks is silent, while a `Countdown` keeps its own announcements and
its own colour, the text colour. Announce a change of state yourself when the user did not cause it.

A menu, a dialog or a sheet opened by something inside the card reads the inverse roles too. Open it from outside the card.
