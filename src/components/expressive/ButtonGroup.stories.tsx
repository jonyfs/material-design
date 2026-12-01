import React from 'react';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {ButtonGroup} from './ButtonGroup';
import {Button} from '../buttons/Button';

const meta = {
  title: 'Expressive/ButtonGroup',
  tags: ['autodocs'],
  component: ButtonGroup,
  args: {connected: false},
  argTypes: {connected: {control: 'boolean'}},
  render: (args) => (
    <ButtonGroup {...args}>
      <Button variant="tonal">Day</Button>
      <Button variant="tonal">Week</Button>
      <Button variant="tonal">Month</Button>
    </ButtonGroup>
  ),
} satisfies Meta<typeof ButtonGroup>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Connected: Story = {args: {connected: true}};
export const Mixed: Story = {
  render: (args) => (
    <ButtonGroup {...args}>
      <Button variant="filled">Save</Button>
      <Button variant="outlined">Cancel</Button>
    </ButtonGroup>
  ),
};
