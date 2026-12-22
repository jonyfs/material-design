# Fab

```tsx
<Fab icon={<Icon name="add" />} accessibilityLabel="New note" onPress={create} />
<Fab size="small" variant="surface" icon={<Icon name="edit" />} accessibilityLabel="Edit" />
<Fab icon={<Icon name="add" />} label="Compose" onPress={compose} />
```

**Placement is the RN-specific problem.** There is no `position: fixed`, so the FAB cannot be pinned
to the viewport. Put it `position: 'absolute'` in a container that fills the screen, and keep it
OUTSIDE any ScrollView — inside one it scrolls away with the content. Offset it with the safe-area
inset, not a fixed bottom value, or it lands under the home indicator.

```tsx
<View style={{flex: 1}}>
  <ScrollView>{content}</ScrollView>
  <Fab style={{position: 'absolute', right: 16, bottom: 16 + insets.bottom}} … />
</View>
```

**Collapsing.** `expanded={false}` turns an extended FAB into its icon, for example while the content scrolls down:

```tsx
<Fab icon={<Icon name="edit" />} label="Compose" expanded={!scrolled} onPress={compose} />
```

The label fades and the width changes once, so nothing is laid out frame by frame. The icon travels to its new place
on a spring, whichever edge the FAB is pinned to; reduced motion skips the travel. The accessible name stays
`accessibilityLabel`, or `label` without one, whether the label shows or not.

One FAB per screen, and only for a genuinely primary creative action. If the screen has no single
most important action, it has no FAB.
