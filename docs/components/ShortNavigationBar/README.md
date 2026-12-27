# ShortNavigationBar

```tsx
<ShortNavigationBar
  items={[{label: 'Home', icon: <Icon name="home" />, activeIcon: <Icon filled>home</Icon>}]}
  activeIndex={0}
  onChange={setIndex}
/>
```

Icon and label sit on one line, so the bar is 64dp rather than 80dp. Use it when vertical space is
tight or the labels are one short word. Use `arrangement="centered"` for three or fewer items —
spreading three items across a wide bar looks accidental.

**Three destinations, four at a push.** The one-line form spends its width on the icon before the
label ever gets any: at four destinations on a 390px phone each item is 91px, of which icon + gap +
inset take 64, leaving 27px — less than the shortest label needs. The component tightens its own
padding past three items, but that only buys headroom; it cannot create width that is not there.

Four or more destinations on a phone is the STACKED case: use `NavigationBar`, which puts the label
under the icon and is M3's compact-width default. Its `destinations`/`activeKey` API is the same
shape, so the swap is a rename. Five or more wants a rail.

`accessibilityLabel` names the navigation landmark. Pass one when a screen has more than one.
