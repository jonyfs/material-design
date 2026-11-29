import React from 'react';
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
  component: FileUpload,
  tags: ['autodocs'],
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
export const Disabled: Story = {args: {disabled: true}};
