A search app bar with a contained search pill, and the full-screen view it expands into.

```tsx
<AppBarWithSearch placeholder="Search mail" query={q} onExpand={() => setOpen(true)} trailing={avatar} />
<ExpandedFullScreenSearchBar open={open} query={q} onQueryChange={setQ} onClose={() => setOpen(false)}>
  {results}
</ExpandedFullScreenSearchBar>
```

The pill is one button whose visible text (placeholder or current query) is its accessible name. The expanded view is a modal dialog filling its container: focus moves to the field, Tab stays inside, Escape, the back button or Android's hardware back calls `onClose`, and focus returns to the pill. Place it in a screen-filling container, outside any ScrollView. Both are controlled, so `open` and `query` always agree. `labels` (`search`, `back`, `clear`) default to English.
