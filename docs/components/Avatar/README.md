# Avatar

```tsx
<Avatar name="Marina Freitas" />
<Avatar name="Rafael Costa" src={user.photo} size="l" status="online" />
<AvatarGroup people={members} max={4} />
```

For people, don't pass a colour. It is derived from `name`, so the same person gets the same colour on
every screen and in every palette, and the three container/on-container pairs it picks from all hold AA.

For a brand mark that has to match the theme, `color` takes a role name: `primary`, `secondary`,
`tertiary`, `error`, their `…Container` roles, or `surfaceContainerHighest`. The initials or icon use
that role's on-colour, so there is no way to pick an unreadable pair.

```tsx
<Avatar name="Acme Studio" color="primary" shape="cookie9" />
```

`shape` is `circle` (default), `rounded` or any [`MaterialShape`](../MaterialShape/README.md) name. On
narrow shapes such as `triangle` the initials shrink to stay on the fill. A photo is clipped to a named
shape on the web only; on a device it stays a circle. An unknown name draws a circle.

**Initials:** first and last word ("Marina Freitas" → MF). A single word gives one letter, not two from
the same word — "Ma" reads like an abbreviation of something else.

**A dead `src` falls back to initials**, not to a broken-image box, so a bad URL costs the photo and
never the identity.

`AvatarGroup` announces its overflow as "and 3 more", not "+3", because "+3" read aloud is "plus three" —
a number, not people.

Sizes: `xs` 24 · `s` 32 · `m` 40 · `l` 56 · `xl` 72. Use `m` in list rows, `l` on profile headers,
`xs`/`s` inside chips and dense tables.
