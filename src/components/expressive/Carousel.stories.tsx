import React from 'react';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {View} from 'react-native';
import {Carousel, CenteredHeroCarousel, UncontainedCarousel} from './Carousel';
import {expectStateLayers} from '../../testing/expectStateLayer';
import {expect, fn, userEvent, within} from 'storybook/test';

const tile = (c: string) => <View style={{flex: 1, backgroundColor: c}} />;
const items = [
  {key: 'a', label: 'Mountain trail', supporting: '12 km hike', media: tile('#8fb996')},
  {key: 'b', label: 'Harbor sunrise', supporting: 'Golden hour', media: tile('#f4d58d')},
  {key: 'c', label: 'City lights', supporting: 'Night walk', media: tile('#9db4d9')},
  {key: 'd', label: 'Desert dunes', supporting: 'Day trip', media: tile('#e6b8a2')},
  {key: 'e', label: 'Quiet forest', supporting: 'Weekend', media: tile('#b5d6b2')},
];

const meta = {
  title: 'Expressive/Carousel',
  tags: ['autodocs'],
  component: Carousel,
  args: {items, variant: 'multi-browse', label: 'Travel ideas'},
  argTypes: {
    variant: {control: 'select', options: ['multi-browse', 'hero', 'uncontained']},
    onSelect: {action: 'select'},
  },
} satisfies Meta<typeof Carousel>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Hero: Story = {args: {variant: 'hero'}};
export const Uncontained: Story = {args: {variant: 'uncontained'}};
export const HeroHelper: Story = {render: (args) => <CenteredHeroCarousel {...args} />};
export const UncontainedHelper: Story = {render: (args) => <UncontainedCarousel {...args} />};
export const CaptionOnly: Story = {args: {items: items.map(({media, ...r}) => r)}};
/** Each item shows hover, press and focus with a state layer shaped like the tile (extraLarge, 28dp) (#211). */
export const StateLayers: Story = {
  args: {items: items.map(({media, ...r}) => r), onSelect: fn()},
  play: async ({canvasElement, args}) => {
    const first = canvasElement.querySelector<HTMLElement>('[role="listitem"] [role="button"]')!;
    await expectStateLayers(first, {radius: 28});
    /* The caption sits on the scrim, which is no longer click-through: a click there still selects the item. */
    (args.onSelect as ReturnType<typeof fn>).mockClear();
    await userEvent.click([...first.querySelectorAll<HTMLElement>('div[dir="auto"]')][0]);
    await expect(args.onSelect).toHaveBeenCalledTimes(1);
  },
};

/** Without `onSelect` the tiles are content, not controls: no button role and no Tab stop, so nothing is announced as actionable. */
export const NotSelectable: Story = {
  args: {onSelect: undefined},
  play: async ({canvasElement}) => {
    const c = within(canvasElement);
    await expect(c.getAllByRole('listitem')).toHaveLength(5);
    await expect(c.queryAllByRole('button')).toHaveLength(0);
    await expect(canvasElement.querySelectorAll('[tabindex="0"]')).toHaveLength(0);
    await expect(c.getByText('Mountain trail')).toBeVisible();
    // No stray source text (a JSX comment written as a bare child) inside the tiles: on native it would throw.
    await expect(canvasElement.textContent).not.toContain('/*');
  },
};

/** With `onSelect` every tile stays a button named by its caption. */
export const Selectable: Story = {
  args: {onSelect: fn()},
  play: async ({canvasElement, args}) => {
    const tile = within(canvasElement).getByRole('button', {name: /Harbor sunrise/});
    await userEvent.click(tile);
    await expect(args.onSelect).toHaveBeenCalledWith(items[1], 1);
    await expect(canvasElement.textContent).not.toContain('/*');
  },
};
