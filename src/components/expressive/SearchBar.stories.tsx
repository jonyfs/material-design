import React from 'react';
import {expect, fn, userEvent, within} from 'storybook/test';
import {expectHitTarget, expectNoStolenPresses} from '../../testing/expectHitTarget';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {SearchBar} from './SearchBar';
import {Icon} from '../core/Icon';
import {expectGrowsWithText} from '../../testing/expectGrowsWithText';

const meta = {
  title: 'Expressive/SearchBar',
  tags: ['autodocs'],
  component: SearchBar,
  args: {placeholder: 'Search', disabled: false},
  argTypes: {disabled: {control: 'boolean'}, onChangeText: {action: 'changeText'}, onSubmit: {action: 'submit'}},
  render: (args) => {
    const [value, setValue] = React.useState(args.value ?? '');
    // Resync when the value control (or a story's args) changes, otherwise the control does nothing.
    React.useEffect(() => setValue(args.value ?? ''), [args.value]);
    return <SearchBar {...args} value={value} onChangeText={(t) => { setValue(t); args.onChangeText?.(t); }} />;
  },
} satisfies Meta<typeof SearchBar>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
/** The browser's own focus outline must not draw a second box inside the field. */
export const NoBrowserFocusBox: Story = {
  play: async ({canvasElement, step}) => {
    const input = within(canvasElement).getAllByRole('textbox')[0] as HTMLInputElement;
    await step('focus and type', async () => {
      await userEvent.click(input);
      await userEvent.type(input, 'Hello');
      await expect(input).toHaveFocus();
    });
    await step('no browser outline on the input', async () => {
      await expect(getComputedStyle(input).outlineStyle).toBe('none');
    });
  },
};
export const WithText: Story = {args: {value: 'Material design'}};
export const WithLeadingAndTrailing: Story = {args: {leading: <Icon name="menu" />, trailing: <Icon name="mic" />, placeholder: 'Search your files'}};
export const Disabled: Story = {args: {disabled: true}};

/** Text scale 2x (toolbar global): the bar is 56dp at least and grows with the field instead of clipping it. */
export const TextScale2x: Story = {
  globals: {textScale: '2'},
  args: {value: 'Material design'},
  play: async ({canvasElement}) => {
    const field = within(canvasElement).getByRole('textbox');
    await expectGrowsWithText(field.parentElement as HTMLElement, field, 56);
  },
};

/** The clear button is drawn at 40dp and answers presses over 48dp, on the web too (hitSlop alone is ignored there). */
export const ClearButtonHitTarget: Story = {
  args: {value: 'Material design', onChangeText: fn(), trailing: <Icon name="mic" />},
  play: async ({canvasElement}) => {
    expectHitTarget(within(canvasElement).getByRole('button', {name: 'Clear search'}), {height: 48, width: 48});
    expectNoStolenPresses(canvasElement);
  },
};
