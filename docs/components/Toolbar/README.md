A floating or docked bar of actions over content — Expressive's replacement for the bottom app bar.

```tsx
<Toolbar variant="floating">
  <IconButton icon={<Icon name="format_bold" />} aria-label="Bold" />
  <ToolbarDivider />
  <IconButton icon={<Icon name="link" />} aria-label="Link" />
</Toolbar>
<Toolbar variant="floating" vertical>…</Toolbar>
```

64dp. Floating toolbars take the full radius and level 3 on surface-container-high; docked ones sit flat with a large top radius. Keep to five actions or fewer.
