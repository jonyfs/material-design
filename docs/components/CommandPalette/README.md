# CommandPalette

```tsx
<CommandPalette open={open} onClose={() => setOpen(false)} commands={[
  {id: 'agenda', group: 'Go to', label: 'Agenda', icon: 'calendar_month', shortcut: 'G A', run: () => nav('/agenda')},
  {id: 'new', group: 'Create', label: 'New appointment', icon: 'add', shortcut: 'N', keywords: 'booking', run: book},
]} />
```

For desktop and tablet apps with more destinations than a rail holds. On a phone, use `SearchBar`.

Open it on ⌘K / Ctrl+K — the app owns the global shortcut; the palette owns everything after. `onClose` answers Escape on the web and Android's hardware back.

Add `keywords` for synonyms people type ("booking" for "appointment"). Show `shortcut` wherever one exists: the palette should teach the keyboard, not replace it.
