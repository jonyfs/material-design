# EmptyState

```tsx
<EmptyState variant="empty" headline="No appointments yet"
  action={{label: 'Book the first one', onPress: book}} />
<EmptyState variant="noResults" action={{label: 'Clear filters', onPress: clear}} />
<EmptyState variant="error" action={{label: 'Try again', onPress: reload}} />
<EmptyState variant="offline" compact />
```

**Pick the variant for the reason, not the look.** Four different situations, four different things
the user can do:

| Variant | Means | Action |
| --- | --- | --- |
| `empty` | nothing exists yet | create the first one |
| `noResults` | the query matched nothing | change the query |
| `error` | loading failed | retry |
| `offline` | no connection | retry; saved data is still there |

The expensive mistake is showing `empty` after a failed request. The user concludes they have no data.

Only `error` uses the error colour. An empty inbox isn't a failure, and colouring it like one teaches
people to ignore red.

`compact` is for an empty section inside a screen — a card, a list group. The full size is for a whole
screen with nothing on it.
