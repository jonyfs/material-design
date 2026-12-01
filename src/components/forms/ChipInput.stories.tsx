import React from 'react';
import {View} from '../../rn';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {ChipInput} from './ChipInput';
import {within} from 'storybook/test';
import {TextScaleContext} from '../TouchTarget';
import {expectHitTarget} from '../../testing/expectHitTarget';

const meta = {
  title: 'Forms/ChipInput',
  tags: ['autodocs'],
  component: ChipInput,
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

const atScale = (scale: number) => (Story: React.ComponentType) => <TextScaleContext.Provider value={scale}><View style={{padding: 72}}><Story /></View></TextScaleContext.Provider>;

/** The remove button is capped by the chip it sits in (6dp sideways, 11dp vertical), so it stops short of 48dp at both text sizes. Measured with real hit tests (web). */
export const HitTarget: Story = {
  decorators: [atScale(1)],
  play: async ({canvasElement}) => {
    expectHitTarget((await within(canvasElement).findByRole('button', {name: /remove design/i})), {height: 38, width: 28});
  },
};
export const HitTarget200: Story = {
  decorators: [atScale(2)],
  play: async ({canvasElement}) => {
    expectHitTarget((await within(canvasElement).findByRole('button', {name: /remove design/i})), {height: 38, width: 28});
  },
};
