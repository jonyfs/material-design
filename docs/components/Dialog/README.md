# Dialog

```tsx
<Dialog
  open={confirm}
  headline="Delete file?"
  actions={<><Button variant="text" onPress={cancel}>Cancel</Button><Button variant="text" onPress={del}>Delete</Button></>}
  onDismiss={cancel}>
  This can't be undone.
</Dialog>
```

The component renders the scrim and surface as an overlay, not a native Modal — so it works in the
preview and on device without Modal's platform quirks. In a real app wrap the tree in
`<Modal transparent>` so it escapes its parent and traps the back button; `onDismiss` is already on
the scrim.

Actions are right-aligned and horizontal. Pass `stackedActions` when two labels would collide — RN
cannot query whether the text fits the way a container query could, so it is your call.
