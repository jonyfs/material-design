import React from 'react';
import {View} from '../../rn';
import {expectDisabledTones} from '../../testing/expectDisabledTones';
import {withToneProbes, toneOf} from '../../testing/ToneProbes';
import {expect, waitFor, within} from 'storybook/test';
import {expectStateLayers, findStateLayers} from '../../testing/expectStateLayer';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {FileUpload, type UploadFile} from './FileUpload';

const files: UploadFile[] = [
  {key: '1', name: 'contract.pdf', size: 482_000, status: 'done'},
  {key: '2', name: 'photo.png', size: 2_300_000, status: 'uploading', progress: 0.45},
  {key: '3', name: 'huge.zip', size: 80_000_000, status: 'error', error: 'File is too large'},
  {key: '4', name: 'notes.txt', size: 1200, status: 'queued'},
];

const meta = {
  title: 'Forms/FileUpload',
  tags: ['autodocs'],
  component: FileUpload,
  args: {label: 'Attachments', accept: 'PDF, PNG or JPG', maxSizeMB: 10, multiple: true, disabled: false, files: []},
  argTypes: {multiple: {control: 'boolean'}, disabled: {control: 'boolean'}, maxSizeMB: {control: 'number'}},
  render: (args) => {
    const [list, setList] = React.useState<UploadFile[]>(args.files ?? []);
    React.useEffect(() => setList(args.files ?? []), [args.files]);
    /* Numbered by pick, not by list length, so a replaced or re-added file never repeats a name. */
    const picks = React.useRef(list.length);
    return (
      <FileUpload
        {...args}
        files={list}
        onPick={() => {
          picks.current += 1;
          const f: UploadFile = {key: String(Date.now()), name: 'file-' + picks.current + '.pdf', size: 120_000, status: 'done'};
          setList((l) => (args.multiple ? [...l, f] : [f]));
        }}
        onRemove={(k) => setList((l) => l.filter((f) => f.key !== k))}
        onRetry={(k) => setList((l) => l.map((f) => (f.key === k ? {...f, status: 'done', error: undefined} : f)))}
      />
    );
  },
} satisfies Meta<typeof FileUpload>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const WithFiles: Story = {args: {files}};
export const SingleFile: Story = {args: {multiple: false}};
/** Disabled follows the M3 disabled tones with no root opacity (#210): the dashed outline is on-surface at 12%
 *  on a sibling layer, and the icon, label and limits are on-surface at 38%. */
export const Disabled: Story = {
  args: {disabled: true}, decorators: [withToneProbes],
  play: async ({canvasElement}) => {
    const zone = await within(canvasElement).findByRole('button', {name: /Attachments/});
    const {content, container} = await expectDisabledTones(zone, {content: 3, container: 1});
    const on = toneOf(canvasElement, 'onSurface');
    await expect(getComputedStyle(container[0]).borderTopColor).toBe(on);
    await expect(getComputedStyle(container[0]).borderTopStyle).toBe('dashed');
    for (const n of content.slice(1)) await expect(getComputedStyle(n).color).toBe(on);
  },
};

/** Disabled covers the whole component, not only the drop zone: retry and remove cannot fire either (#234). */
export const DisabledWithFiles: Story = {
  args: {disabled: true, files},
  play: async ({canvasElement}) => {
    const c = within(canvasElement);
    for (const name of ['Retry huge.zip', 'Remove contract.pdf', 'Remove huge.zip']) {
      await expect(await c.findByRole('button', {name})).toHaveAttribute('aria-disabled', 'true');
    }
  },
};
export const LongFileNameNarrow: Story = {
  args: {files: [
    {key: 'l1', name: 'quarterly-financial-statement-final-reviewed-v12-signed.pdf', size: 2_400_000, status: 'done'},
    {key: 'l2', name: 'scan-of-the-original-contract-with-all-annexes.png', size: 8_100_000, status: 'error', error: 'Larger than the 5 MB limit. Choose a smaller file.'},
  ]},
  decorators: [(Story) => <View style={{width: 300}}><Story /></View>],
};

/** Web: the drop zone shows hover, keyboard focus with the ring, and pressed, in on-surface (light and dark). */
export const DropZoneStateLayers: Story = {
  decorators: [withToneProbes],
  play: async ({canvasElement, userEvent: user}) => {
    const zone = await within(canvasElement).findByRole('button', {name: /Attachments/});
    await expectStateLayers(zone);
    await user.hover(zone);
    await waitFor(() => expect(findStateLayers(zone)).toHaveLength(1));
    await expect(getComputedStyle(findStateLayers(zone)[0]!).backgroundColor).toBe(toneOf(canvasElement, 'onSurface'));
    await user.unhover(zone);
  },
};
export const DropZoneStateLayersDark: Story = {...DropZoneStateLayers, globals: {mode: 'dark'}};

/** A zone that is disabled while the pointer rests on it (a form that locks on submit) drops the layer. */
export const DisabledWhileHovered: Story = {
  tags: ['!autodocs'],
  argTypes: {disabled: {control: false}},
  render: (args) => {
    const [disabled, setDisabled] = React.useState(false);
    return (
      <View style={{gap: 16}}>
        <FileUpload {...args} disabled={disabled} />
        <button type="button" onClick={() => setDisabled(true)}>Lock</button>
      </View>
    );
  },
  play: async ({canvas, userEvent: user}) => {
    const zone = await canvas.findByRole('button', {name: /Attachments/});
    await user.hover(zone);
    await waitFor(() => expect(findStateLayers(zone)).toHaveLength(1));
    /* A click from script: the pointer stays on the zone. */
    canvas.getByRole('button', {name: 'Lock'}).click();
    await waitFor(() => expect(zone).toHaveAttribute('aria-disabled', 'true'));
    await expect(findStateLayers(zone)).toHaveLength(0);
  },
};

const everyStatus: UploadFile[] = [
  {key: '1', name: 'contract.pdf', size: 482_000, status: 'done'},
  {key: '2', name: 'photo.png', size: 2_300_000, status: 'uploading', progress: 0.45},
  {key: '3', name: 'huge.zip', size: 80_000_000, status: 'error'},
  {key: '4', name: 'notes.txt', size: 1200, status: 'queued'},
];

/** The built-in English, visible and as read by a screen reader. */
export const DefaultWording: Story = {
  args: {files: everyStatus},
  play: async ({canvas}) => {
    const zone = canvas.getByRole('button', {name: /Attachments/});
    await expect(zone).toHaveAccessibleName('Attachments. PDF, PNG or JPG, up to 10 MB each');
    await expect(canvas.getByText('PDF, PNG or JPG, up to 10 MB each')).toBeVisible();
    const rows = canvas.getAllByRole('listitem');
    const metas = ['471 KB · Uploaded', '45% · 2.2 MB', 'Upload failed', '1 KB'];
    for (const [i, meta] of metas.entries()) {
      await expect(rows[i]).toHaveAccessibleName(everyStatus[i]!.name + ', ' + meta);
      await expect(within(rows[i]!).getByText(meta)).toBeVisible();
    }
    await expect(canvas.getByRole('button', {name: 'Retry huge.zip'})).toBeVisible();
    await expect(canvas.getByRole('button', {name: 'Remove contract.pdf'})).toBeVisible();
  },
};

export const SingleFileLimit: Story = {
  args: {multiple: false},
  play: async ({canvas}) => {
    await expect(canvas.getByRole('button', {name: /Attachments/})).toHaveAccessibleName('Attachments. PDF, PNG or JPG, up to 10 MB');
  },
};

/** `labels` and `formatSize` replace every built-in string (#497). */
export const CustomWording: Story = {
  args: {
    files: everyStatus,
    formatSize: (bytes: number) => bytes + ' bytes',
    labels: {
      limit: (mb: number, multiple: boolean) => (multiple ? 'each file at most ' : 'at most ') + mb + ' megabytes',
      percent: (percent: number) => percent + ' per cent',
      uploaded: 'Sent',
      failed: 'Not sent',
      retry: (name: string) => 'Send ' + name + ' again',
      remove: (name: string) => 'Discard ' + name,
    },
  },
  play: async ({canvas}) => {
    const limits = 'PDF, PNG or JPG, each file at most 10 megabytes';
    await expect(canvas.getByRole('button', {name: /Attachments/})).toHaveAccessibleName('Attachments. ' + limits);
    await expect(canvas.getByText(limits)).toBeVisible();
    const rows = canvas.getAllByRole('listitem');
    const metas = ['482000 bytes · Sent', '45 per cent · 2300000 bytes', 'Not sent', '1200 bytes'];
    for (const [i, meta] of metas.entries()) {
      await expect(rows[i]).toHaveAccessibleName(everyStatus[i]!.name + ', ' + meta);
      await expect(within(rows[i]!).getByText(meta)).toBeVisible();
    }
    await expect(canvas.getByRole('button', {name: 'Send huge.zip again'})).toBeVisible();
    for (const f of everyStatus) await expect(canvas.getByRole('button', {name: 'Discard ' + f.name})).toBeVisible();
  },
};
