import React from 'react';
import {View} from '../../rn';
import {expectDisabledTones} from '../../testing/expectDisabledTones';
import {withToneProbes, toneOf} from '../../testing/ToneProbes';
import {expect, within} from 'storybook/test';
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
    return (
      <FileUpload
        {...args}
        files={list}
        onPick={() =>
          setList((l) => {
            const f: UploadFile = {key: String(Date.now()), name: 'file-' + (l.length + 1) + '.pdf', size: 120_000, status: 'done'};
            return args.multiple ? [...l, f] : [f];
          })
        }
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
