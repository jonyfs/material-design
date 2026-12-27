The page-level loading, slow and failed states, composed from `Skeleton`, `Banner` and `Button`.

```tsx
<LoadingState state={status} onRetry={reload} slowAfterMs={8000} skeleton={<ListSkeleton />}>
  <MessageList />
</LoadingState>
```

`state` is `loading`, `error` or `ready`. While loading it shows `skeleton` (default: a rectangle and three lines) and starts a clock; after `slowAfterMs` (default 8000, 0 turns it off) a warning `Banner` says it is taking longer and offers Retry, and the skeleton stays. On `error` the `ErrorState` view replaces it, with a Retry button when `onRetry` is given; on `ready` it renders `children`. Retry restarts the clock and moves focus to the page region (`labels.region`, default "Page content"), because the pressed button is unmounted. One polite status region is mounted from the first render and its text follows the phase (`labels.loading`, `labels.slow`, `labels.error`, and `labels.ready`, silent by default); the skeleton is one busy region and its pulse keeps running under reduced motion, since it only fades. `ErrorState` has no alert role, so it is not announced twice inside `LoadingState`; used alone it is static. All words are props with English defaults (`labels.retry`, `errorHeadline`, `errorBody`, `slowTitle`). The phase rule is `loadPhase` in `loadPhase.js` (unit tested).
