import React from 'react';
import {expectDisabledTones} from '../../testing/expectDisabledTones';
import {within} from 'storybook/test';
import {withToneProbes, toneOf} from '../../testing/ToneProbes';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {expect, waitFor} from 'storybook/test';
import {WeekStrip, type WeekStripDay} from './WeekStrip';

const days: WeekStripDay[] = [
  {date: '2030-01-14', availability: 'open'},
  {date: '2030-01-15', availability: 'few'},
  {date: '2030-01-16', availability: 'full'},
  {date: '2030-01-17', availability: 'open'},
  {date: '2030-01-18', availability: 'open'},
  {date: '2030-01-19', availability: 'few'},
  {date: '2030-01-20', availability: 'closed'},
  {date: '2030-01-21', availability: 'open'},
];

const meta = {
  title: 'Forms/WeekStrip',
  tags: ['autodocs'],
  component: WeekStrip,
  args: {days, locale: 'en-US'},
  argTypes: {locale: {control: 'select', options: ['en-US', 'en-GB', 'pt-BR']}},
  render: (args) => {
    const [sel, setSel] = React.useState<string | undefined>(args.selected);
    React.useEffect(() => setSel(args.selected), [args.selected]);
    return <WeekStrip {...args} selected={sel} onSelect={setSel} />;
  },
} satisfies Meta<typeof WeekStrip>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
/** A closed day follows the M3 disabled tones with no root opacity (#210): weekday and date are on-surface at 38%. */
export const Closed: Story = {
  decorators: [withToneProbes],
  play: async ({canvasElement}) => {
    const closed = await within(canvasElement).findByRole('tab', {name: /closed/});
    const {content} = await expectDisabledTones(closed, {content: 2});
    for (const n of content) await expect(getComputedStyle(n).color).toBe(toneOf(canvasElement, 'onSurface'));
  },
};
export const Preselected: Story = {args: {selected: '2030-01-17'}};
export const Portuguese: Story = {args: {locale: 'pt-BR'}};
export const AllOpen: Story = {args: {days: days.map((d) => ({...d, availability: 'open' as const}))}};

/** Web: the chosen day tab publishes aria-selected. Checks the DOM attribute, since react-native-web drops accessibilityState. */
export const AriaSelected: Story = {
  args: {selected: '2030-01-17'},
  play: async ({canvasElement}) => {
    await waitFor(() => expect(canvasElement.querySelector('[aria-selected="true"]')).not.toBeNull());
    await expect(canvasElement.querySelector('[aria-selected="false"]')).not.toBeNull();
  },
};
