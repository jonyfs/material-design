import React from 'react';
import {Text} from 'react-native';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {Accordion} from './Accordion';

const items = [
  {key: 'a', title: 'Shipping', supporting: '2 to 5 business days', content: <Text>Orders ship within one business day.</Text>},
  {key: 'b', title: 'Returns', content: <Text>Return any item within 30 days.</Text>},
  {key: 'c', title: 'Warranty', content: <Text>One year limited warranty.</Text>},
  {key: 'd', title: 'Disabled section', content: <Text>Not reachable.</Text>, disabled: true},
];

const meta = {
  title: 'Collections/Accordion',
  component: Accordion,
  tags: ['autodocs'],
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
