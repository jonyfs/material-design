# ElasticPress

```tsx
<ElasticRow>
  <Button>Scan</Button>
  <Button>Link</Button>
  <Button>Purge</Button>
</ElasticRow>

<ElasticPress><Fab icon={<Icon name="bolt" />} /></ElasticPress>
```

Works under any theme scope, not only futurist: **yes** (see [Theme contract](#theme-contract)).

`ElasticRow` is for a small, deliberate group — a toolbar, a segmented control. On a long list the
neighbour push reads as instability rather than as physics.

The spring overshoots about 32% (ζ=0.34, measured in a browser: 2 swings, settled in about 430 ms), which is well past the expressive scheme's spatial springs.
That is the intent, and it is also why it does not belong on anything the user will trigger dozens
of times in a row.

Honours `prefers-reduced-motion`.

## Theme contract

**Outside the futurist theme: yes.** Reads no theme token at all. It only animates its children.

`ElasticRow` and `ElasticPress` wrap children in animated views and add press detection. They call neither `useTheme` nor any colour. Measured under saffron with motion enabled, pressing a child with the pointer scaled its wrapper to 0.93 and releasing returned it to 1. With motion enabled, `ElasticRow` (not the single `ElasticPress`) logs one `useNativeDriver` warning from `Animated`; it also appears inside futurist, and it is absent when the OS asks for reduced motion, because nothing animates. What a theme changes is the children (here a tonal `Button`), which carry their own roles.

| Token or dependency | Used for | Fallback outside futurist | Effect when absent |
| --- | --- | --- | --- |
| None | The component reads no token | Not applicable | Not applicable |
| `prefers-reduced-motion` (web) | Turns the spring off | Theme independent | The spring runs |
| DOM pointer and key listeners (web), touch props (native) | Press detection | Theme independent | No press animation |

Not read: No `useTheme`, no `data-theme`, no CSS variable, no colour.

See also the [overview of all six components](../futurist-theme-contract.md), where the method and the findings are written down.
