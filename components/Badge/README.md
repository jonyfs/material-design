# Badge

```tsx
<Badge />
<Badge count={3} />
<Badge count={1284} max={99} />
```

**Watch `overflow` on the ancestors.** A badge pinned outside its parent's bounds is clipped by any
ancestor with `overflow: 'hidden'` — and Card sets exactly that. Pin badges inside a wrapper that
does not clip, not directly inside a Card.

Always cap with `max`. An uncapped four-digit badge stretches the pill until it stops looking like a
badge. The cap affects only what is DRAWN — the announcement uses the real number, because a screen
reader has no width limit.

Pass `label` so the count means something: `<Badge count={3} label="unread messages" />` announces
"3 unread messages" instead of "3".

The dot form is for "something changed"; the count form is for "how many". Do not use a count when
the number is not actionable.
