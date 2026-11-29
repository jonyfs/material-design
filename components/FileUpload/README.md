# FileUpload

```tsx
<FileUpload
  accept="PDF, PNG or JPG"
  maxSizeMB={10}
  files={files}
  onPick={async () => {
    const r = await DocumentPicker.getDocumentAsync({multiple: true});
    if (!r.canceled) startUploads(r.assets);
  }}
  onRemove={remove}
  onRetry={retry}
/>
```

**It doesn't open a picker.** React Native has no file input, and which picker an app uses — and with
what permissions and filters — is the app's call. `onPick` runs yours; you hand the results back in
`files`, updating each one's `status` and `progress` as it uploads.

Keep **one entry per file**. Uploads fail individually, and a single bar for five files hides which one
failed.

`accept` and `maxSizeMB` are **displayed** in the drop zone. Still enforce them in your picker, but say
them first: a user who learns the 10 MB limit by being rejected has already picked the 40 MB file.

A failed file should carry `error` with the reason ("Larger than 10 MB", "Connection lost") so the user
knows whether retrying will help.
