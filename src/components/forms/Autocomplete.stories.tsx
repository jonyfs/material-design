import React from 'react';
import {View} from '../../rn';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {Autocomplete} from './Autocomplete';
import {expect, userEvent, waitFor, within} from 'storybook/test';
import {expectPointerLayers} from '../../testing/expectStateLayer';
import {TextScaleContext} from '../TouchTarget';
import {expectHitTarget} from '../../testing/expectHitTarget';

const options = [
  {label: 'Apple', value: 'apple', supporting: 'Fruit'},
  {label: 'Apricot', value: 'apricot', supporting: 'Fruit'},
  {label: 'Banana', value: 'banana', supporting: 'Fruit'},
  {label: 'Blueberry', value: 'blueberry', supporting: 'Berry'},
  {label: 'Cherry', value: 'cherry', supporting: 'Berry'},
];

const meta = {
  title: 'Forms/Autocomplete',
  tags: ['autodocs'],
  component: Autocomplete,
  args: {label: 'Fruit', options, variant: 'outlined', freeSolo: false, disabled: false, error: false},
  argTypes: {
    variant: {control: 'select', options: ['filled', 'outlined']},
    freeSolo: {control: 'boolean'},
    disabled: {control: 'boolean'},
    error: {control: 'boolean'},
    minChars: {control: 'number'},
    maxResults: {control: 'number'},
  },
  render: (args) => {
    const [text, setText] = React.useState(args.value ?? '');
    React.useEffect(() => setText(args.value ?? ''), [args.value]);
    return <Autocomplete {...args} value={text} onChangeText={setText} onSelect={(o) => setText(o.label)} />;
  },
} satisfies Meta<typeof Autocomplete>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Filled: Story = {args: {variant: 'filled'}};
export const FreeSolo: Story = {args: {freeSolo: true, supporting: 'Any text is accepted'}};
export const MinChars: Story = {args: {minChars: 2, supporting: 'Type at least 2 characters'}};
export const WithHelperText: Story = {args: {supporting: 'Pick a fruit from the list'}};
export const Error: Story = {args: {error: true, errorText: 'Select a valid option'}};
export const Disabled: Story = {args: {disabled: true, value: 'Apple'}};
export const NoResults: Story = {args: {value: 'zzz', emptyText: 'No matches'}};

export const LongOptionsNarrow: Story = {
  args: {value: 'a', options: [{label: 'An extremely long suggestion that has to wrap inside a narrow menu', value: 'x', supporting: 'Supporting text that is also fairly long'}, ...options]},
  decorators: [(Story) => <View style={{width: 240, minHeight: 320}}><Story /></View>],
};

const atScale = (scale: number) => (Story: React.ComponentType) => <TextScaleContext.Provider value={scale}><View style={{padding: 72}}><Story /></View></TextScaleContext.Provider>;

/** The clear button reaches 48dp tall; sideways reach is capped at 4dp so it stays out of the field's text. Measured with real hit tests (web). */
export const HitTarget: Story = {
  args: {value: 'Apple'},
  decorators: [atScale(1)],
  play: async ({canvasElement}) => {
    expectHitTarget((await within(canvasElement).findByRole('button', {name: 'Clear'})), {height: 48, width: 32});
  },
};
export const HitTarget200: Story = {
  args: {value: 'Apple'},
  decorators: [atScale(2)],
  play: async ({canvasElement}) => {
    expectHitTarget((await within(canvasElement).findByRole('button', {name: 'Clear'})), {height: 48, width: 32});
  },
};

/** Web: hover and press tint a suggestion with the state-layer tokens. Focus stays in the input (aria-activedescendant), so a row has no focus layer. */
export const StateLayers: Story = {
  args: {value: 'a'},
  play: async ({canvasElement}) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('combobox'));
    await waitFor(() => expect(canvas.getAllByRole('option').length).toBeGreaterThan(1));
    await expectPointerLayers(canvas.getAllByRole('option')[1]);
  },
};
