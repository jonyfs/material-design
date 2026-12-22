# Tabs

```tsx
<Tabs tabs={[{key: 'a', label: 'Overview'}, {key: 'b', label: 'Activity'}]} activeKey={tab} onChange={setTab} />
<Tabs variant="secondary" scrollable tabs={many} activeKey={tab} onChange={setTab} />
```

Primary tabs carry a short pill indicator under the label; secondary tabs carry a full-width
underline. They are different shapes, not a colour swap, and the choice signals hierarchy — primary
for top-level views, secondary for a subsection within one.

The indicator position is measured from tab layouts via `onLayout`, because RN cannot read a
sibling's box the way a CSS `::after` transform did. It settles one frame after mount, which is
imperceptible but real — do not assert on it synchronously in tests.

The indicator slides to a newly selected tab on `standardFastSpatial`; under reduced motion it is there at
once. A resize or a font load moves it without a slide.

Use `scrollable` past four tabs; fixed tabs past four crush the labels. A scrollable strip brings the
selected tab into view at the start and whenever `activeKey` changes, whatever changed it, and leaves the
strip where the user scrolled it otherwise.

An `icon` takes its label's colour, `primary` when selected and `onSurfaceVariant` when not, and 24dp. A
`color` or `size` on the node wins.
