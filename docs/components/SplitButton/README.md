One immediate action plus a menu of related ones, split across two targets.

```tsx
<SplitButton label="Save" icon={<Icon name="save" />} open={open} onPress={save} onToggle={() => setOpen(!open)} moreLabel="Save options" />
```

Use it when there is a clear default and two or three variants of it. If there is no obvious default, use a plain Button plus a Menu instead. The menu is yours to render below it; the chevron turns to point up while `open`, and screen readers hear the trailing half as expanded or collapsed.

`size` takes the Button sizes and applies to both halves, which share one height, fill, outline and shadow.
