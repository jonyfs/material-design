# Rating

```tsx
<Rating value={4.6} count={212} />            // display
<Rating value={stars} onChange={setStars} />  // input
```

With no `onChange` it's a **display**: halves render, it isn't focusable, and it's announced as "4.6 out of 5, 212 reviews". With `onChange` it's a radio group of whole stars, driven by arrow keys.

`label` says what is rated. It names the radio group, and a display announces it before the score ("Neighbourhood rating, 4.6 out of 5"), so it should not repeat the score.

To translate, pass `locale` for the number and `labels` for the sentences. Here `t` is your app's translation function:

```tsx
<Rating value={3.9} count={212} locale="pt-BR" label={t('score')}
  labels={{value: (value, max, count) => t('ratingValue', {value, max, count})}} />
<Rating value={stars} onChange={setStars} label={t('yourScore')}
  labels={{star: (n, max) => t('ratingStar', {n, max})}} />
```

Show `count` beside every displayed rating. A 5.0 from two reviews and from two thousand look identical without it.
