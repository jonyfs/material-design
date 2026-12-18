import React from 'react';
import {expect, waitFor} from 'storybook/test';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {IconButton} from '../buttons/IconButton';
import {Icon} from '../core/Icon';
import {TopAppBar} from './TopAppBar';
import {narrow, narrowRtl} from './storyFrames';

const leading = <IconButton accessibilityLabel="Back" icon={<Icon name="arrow_back" />} onPress={() => {}} />;
const trailing = (
  <>
    <IconButton accessibilityLabel="Search" icon={<Icon name="search" />} onPress={() => {}} />
    <IconButton accessibilityLabel="More" icon={<Icon name="more_vert" />} onPress={() => {}} />
  </>
);

const meta = {
  title: 'Navigation/TopAppBar',
  tags: ['autodocs'],
  component: TopAppBar,
  args: {variant: 'small', title: 'Inbox', leading, trailing, scrolled: false},
  argTypes: {
    variant: {control: 'select', options: ['small', 'center', 'medium', 'large']},
    title: {control: 'text'},
    scrolled: {control: 'boolean'},
  },
} satisfies Meta<typeof TopAppBar>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
/** One leading and two trailing icons: the title is centred on the bar, not between the unequal slots. */
export const CenterAligned: Story = {
  args: {variant: 'center'},
  play: async ({canvasElement}) => {
    const title = await waitFor(() => {
      const h = canvasElement.querySelector<HTMLElement>('[role="heading"]');
      if (!h) throw new Error('no title');
      return h;
    });
    // The slots settle after one layout pass, so the check waits for it.
    await waitFor(() => {
      const bar = title.parentElement!.parentElement!.getBoundingClientRect();
      const range = document.createRange();
      range.selectNodeContents(title);
      const text = range.getBoundingClientRect();
      expect(Math.abs((text.left + text.width / 2) - (bar.left + bar.width / 2))).toBeLessThanOrEqual(1);
    });
  },
};
export const Medium: Story = {args: {variant: 'medium'}};
export const Large: Story = {args: {variant: 'large'}};
export const Scrolled: Story = {args: {scrolled: true}};
/** `null`, not `undefined`, empties the slots: an explicit null overrides the meta default unambiguously. */
export const TitleOnly: Story = {args: {leading: null, trailing: null}};

const longTitle = 'Quarterly planning notes for the whole product team';
/** A title longer than the bar: small and centered bars truncate on one line, medium and large wrap to two and the bar grows. */
export const LongTitleSmall: Story = {args: {title: longTitle}, decorators: [narrow]};
export const LongTitleCenter: Story = {args: {title: longTitle, variant: 'center'}, decorators: [narrow]};
export const LongTitleMedium: Story = {args: {title: longTitle, variant: 'medium'}, decorators: [narrow]};
export const LongTitleLargeRtl: Story = {args: {title: longTitle, variant: 'large'}, decorators: [narrowRtl]};
