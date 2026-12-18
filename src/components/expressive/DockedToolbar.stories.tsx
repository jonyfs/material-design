import React from 'react';
import {expect, within} from 'storybook/test';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {DockedToolbar, FlexibleBottomAppBar} from './DockedToolbar';
import {IconButton} from '../buttons/IconButton';
import {Fab} from '../buttons/Fab';
import {Icon} from '../core/Icon';

const meta = {
  title: 'Expressive/DockedToolbar',
  tags: ['autodocs'],
  component: DockedToolbar,
  args: {vibrant: false},
  argTypes: {vibrant: {control: 'boolean'}},
  render: (args) => (
    <DockedToolbar {...args}>
      <IconButton variant="standard" icon={<Icon name="edit" />} accessibilityLabel="Edit" />
      <IconButton variant="standard" icon={<Icon name="share" />} accessibilityLabel="Share" />
      <IconButton variant="standard" icon={<Icon name="delete" />} accessibilityLabel="Delete" />
      <IconButton variant="standard" icon={<Icon name="more_vert" />} accessibilityLabel="More" />
    </DockedToolbar>
  ),
} satisfies Meta<typeof DockedToolbar>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Vibrant: Story = {args: {vibrant: true}};

const actions = [
  <IconButton key="a" variant="standard" icon={<Icon name="search" />} accessibilityLabel="Search" />,
  <IconButton key="b" variant="standard" icon={<Icon name="filter_list" />} accessibilityLabel="Filter" />,
  <IconButton key="c" variant="standard" icon={<Icon name="more_vert" />} accessibilityLabel="More" />,
];

export const FlexibleSpaced: Story = {
  render: () => (
    <FlexibleBottomAppBar arrangement="spaced" fab={<Fab icon={<Icon name="add" />} accessibilityLabel="Add" />}>
      {actions}
    </FlexibleBottomAppBar>
  ),
};
export const FlexibleCentered: Story = {render: () => <FlexibleBottomAppBar arrangement="centered">{actions}</FlexibleBottomAppBar>};
export const FlexibleStartLarge: Story = {render: () => <FlexibleBottomAppBar arrangement="start" height="large">{actions}</FlexibleBottomAppBar>};

/** FlexibleBottomAppBar is a toolbar, like DockedToolbar: assistive tech hears the group of actions as one. */
export const FlexibleIsToolbar: Story = {
  render: () => <FlexibleBottomAppBar>{actions}</FlexibleBottomAppBar>,
  play: async ({canvasElement}) => {
    await expect(within(canvasElement).getByRole('toolbar')).toBeInTheDocument();
  },
};
