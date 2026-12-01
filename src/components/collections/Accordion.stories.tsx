import React from 'react';
import {expect, waitFor} from 'storybook/test';
import {expectStateLayers} from '../../testing/expectStateLayer';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {Accordion} from './Accordion';
import {ThemedText} from './StoryText';

const items = [
  {key: 'a', title: 'Shipping', supporting: '2 to 5 business days', content: <ThemedText>Orders ship within one business day.</ThemedText>},
  {key: 'b', title: 'Returns', content: <ThemedText>Return any item within 30 days.</ThemedText>},
  {key: 'c', title: 'Warranty', content: <ThemedText>One year limited warranty.</ThemedText>},
  {key: 'd', title: 'Disabled section', content: <ThemedText>Not reachable.</ThemedText>, disabled: true},
];

const meta = {
  title: 'Collections/Accordion',
  tags: ['autodocs'],
  component: Accordion,
  args: {items, variant: 'divided', multiple: false},
  argTypes: {
    variant: {control: 'select', options: ['divided', 'separated']},
    multiple: {control: 'boolean'},
  },
} satisfies Meta<typeof Accordion>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Separated: Story = {args: {variant: 'separated'}};
export const Multiple: Story = {args: {multiple: true, defaultOpen: ['a', 'b']}};
export const Controlled: Story = {
  render: (args) => {
    const [open, setOpen] = React.useState<string[]>(['b']);
    return <Accordion {...args} open={open} onChange={setOpen} />;
  },
};
export const LongText: Story = {
  args: {items: [{key: 'x', title: 'How do I change the email address that receives billing notifications?', supporting: 'Applies to every workspace you own', content: 'Open billing settings, choose the notifications tab and select a new address. We send a confirmation link to the new address, and the change takes effect once you open it.'}], defaultOpen: ['x']},
};

/** Web: hover, focus and press tint the control with the state-layer tokens (hover 0.08, focus 0.10, pressed 0.10). */
export const StateLayers: Story = {
  play: async ({canvasElement}) => {
    await waitFor(() => expect(canvasElement.querySelectorAll('[aria-expanded]').length).toBeGreaterThan(0));
    await expectStateLayers(canvasElement.querySelectorAll<HTMLElement>('[aria-expanded]')[0]);
  },
};
