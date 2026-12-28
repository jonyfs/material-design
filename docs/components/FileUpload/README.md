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

## Other languages

`label`, `accept` and each file's `error` are yours already. `labels` replaces the rest of the words, and
`formatSize` replaces the file size, which otherwise uses `formatBytes` and a point for decimals.

```tsx
const format = (n: number, unit: 'byte' | 'kilobyte' | 'megabyte') =>
  new Intl.NumberFormat(locale, {style: 'unit', unit, maximumFractionDigits: unit === 'megabyte' ? 1 : 0}).format(n);
const fileSize = (bytes: number) =>
  bytes < 1024 ? format(bytes, 'byte')
  : bytes < 1024 * 1024 ? format(bytes / 1024, 'kilobyte')
  : format(bytes / 1024 / 1024, 'megabyte');

<FileUpload
  label={t('upload.label')}
  accept={t('upload.types')}
  maxSizeMB={10}
  formatSize={fileSize}
  labels={{
    limit: (mb, multiple) => t(multiple ? 'upload.limitEach' : 'upload.limit', {mb}),
    percent: (percent) => t('upload.percent', {percent}),
    uploaded: t('upload.done'),
    failed: t('upload.failed'),
    retry: (name) => t('upload.retry', {name}),
    remove: (name) => t('upload.remove', {name}),
  }}
/>
```
