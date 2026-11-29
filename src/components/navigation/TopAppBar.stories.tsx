import React from 'react';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {IconButton} from '../buttons/IconButton';
import {Icon} from '../core/Icon';
import {TopAppBar} from './TopAppBar';

const leading = <IconButton accessibilityLabel="Back" icon={<Icon name="arrow_back" />} onPress={() => {}} />;
const trailing = (
  <>
    <IconButton accessibilityLabel="Search" icon={<Icon name="search" />} onPress={() => {}} />
    <IconButton accessibilityLabel="More" icon={<Icon name="more_vert" />} onPress={() => {}} />
  </>
);

const meta = {
  title: 'Navigation/TopAppBar',
  component: TopAppBar,
  tags: ['autodocs'],
  args: {variant: 'small', title: 'Inbox', leading, trailing, scrolled: false},
  argTypes: {
    variant: {control: 'select', options: ['small', 'center', 'medium', 'large']},
    title: {control: 'text'},
    scrolled: {control: 'boolean'},
  },
} satisfies Meta<typeof TopAppBar>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Small: Story = {};
export const CenterAligned: Story = {args: {variant: 'center'}};
export const Medium: Story = {args: {variant: 'medium'}};
export const Large: Story = {args: {variant: 'large'}};
export const Scrolled: Story = {args: {scrolled: true}};
/** `null`, not `undefined`, empties the slots: an explicit null overrides the meta default unambiguously. */
export const TitleOnly: Story = {args: {leading: null, trailing: null}};
