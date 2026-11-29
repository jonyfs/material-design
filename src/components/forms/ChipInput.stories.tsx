import React from 'react';
import {View} from '../../rn';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {ChipInput} from './ChipInput';

const meta = {
  title: 'Forms/ChipInput',
  component: ChipInput,
  tags: ['autodocs'],
  args: {label: 'Tags', value: ['design', 'react'], disabled: false},
  argTypes: {disabled: {control: 'boolean'}, max: {control: 'number'}, validate: {control: false}},
  render: (args) => {
    const [v, setV] = React.useState<string[]>(args.value ?? []);
    React.useEffect(() => setV(args.value ?? []), [args.value]);
    return <ChipInput {...args} value={v} onChange={setV} />;
  },
} satisfies Meta<typeof ChipInput>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Empty: Story = {args: {value: []}};
export const WithHelperText: Story = {args: {supporting: 'Press Enter to add a tag'}};
export const MaxTags: Story = {args: {max: 3, value: ['a', 'b', 'c'], supporting: 'At most 3 tags'}};
export const EmailValidation: Story = {
  args: {label: 'Recipients', value: ['ana@example.com'], placeholder: 'Add an email', validate: (t: string) => /^\S+@\S+\.\S+$/.test(t), supporting: 'Invalid emails are rejected'},
};
export const Disabled: Story = {args: {disabled: true}};

export const InvalidEntries: Story = {
  args: {label: 'Recipients', value: ['ana@example.com', 'not-an-email'], validate: (t: string) => /^\S+@\S+\.\S+$/.test(t)},
};
export const LongTagNarrow: Story = {
  args: {label: 'Tags', value: ['a-single-tag-that-is-much-longer-than-the-field-is-wide', 'short']},
  decorators: [(Story) => <View style={{width: 240}}><Story /></View>],
};
