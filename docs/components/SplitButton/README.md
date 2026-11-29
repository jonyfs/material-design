One immediate action plus a menu of related ones, split across two targets.

```tsx
<SplitButton label="Save" icon={<Icon name="save" />} options={['Save as draft', 'Save and publish']} onPress={save} onSelect={handle} />
```

Use it when there is a clear default and two or three variants of it. If there is no obvious default, use a plain Button plus a Menu instead. The chevron rotates 180° while the menu is open.
