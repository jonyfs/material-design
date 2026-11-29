# Pagination

```tsx
<Pagination page={page} pageCount={24} onChange={setPage} />
<Pagination page={page} pageCount={24} onChange={setPage} compact />
```

For result sets where **position means something** — search results someone returns to, a table cited
by page, an admin list. For feeds, use infinite scroll or "Load more".

The window always has the same number of slots (2·`siblings` + 5 once the set is long enough), so the
buttons never shift under the pointer as you click through. It never hides a single page behind "…",
since the ellipsis would take the same room the number does.

Use `compact` on phones — seven 48dp targets don't fit — and for tables where the count matters more
than jumping to page 9.

`page` is 1-based. `pageWindow(page, count, siblings)` is exported if a table needs to draw its own
controls with the same behaviour.
