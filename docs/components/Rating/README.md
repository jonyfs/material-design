# Rating

```tsx
<Rating value={4.6} count={212} />            // display
<Rating value={stars} onChange={setStars} />  // input
```

With no `onChange` it's a **display**: halves render, it isn't focusable, and it's announced as "4.6 out of 5, 212 reviews". With `onChange` it's a radio group of whole stars. Arrow keys move through the scores, and Enter or Space picks the focused star.

On the web, when `value` changes after an arrow key or a press, focus moves to the group's tab stop: the checked star, or the first one when the score is 0. Focus that is outside the group stays where it is. Your `onChange` may answer with a different score, for example 0 to clear the rating, if it does so in the same update. If it answers an arrow key or a press later, say after a request, with a score other than the one asked for, focus does not move.

`label` says what is rated. It names the radio group, and a display announces it before the score ("Neighbourhood rating, 4.6 out of 5"), so it should not repeat the score.

To translate, pass `locale` for the numbers and `labels` for the sentences. A `locale` that is not a BCP 47 tag, such as
`pt_BR`, is ignored. Here `t` is your app's translation function:

```tsx
<Rating value={3.9} count={212} locale="pt-BR" label={t('score')}
  labels={{value: (value, max, count) => t('ratingValue', {value, max, count})}} />
<Rating value={stars} onChange={setStars} label={t('yourScore')}
  labels={{star: (n, max) => t('ratingStar', {n, max})}} />
```

Show `count` beside every displayed rating. A 5.0 from two reviews and from two thousand look identical without it.
