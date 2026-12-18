import React from 'react';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {View} from 'react-native';
import {Carousel, CenteredHeroCarousel, UncontainedCarousel} from './Carousel';
import {expectStateLayers} from '../../testing/expectStateLayer';
import {expect, fn, userEvent, waitFor, within} from 'storybook/test';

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

/* The scrolling element: react-native-web puts the list role on the ScrollView's own node. */
const scroller = (root: HTMLElement) => root.querySelector<HTMLElement>('[role="list"]')!;

/**
 * Multi-browse and hero snap: a scroll that stops between two items settles on an item's leading edge
 * (CSS scroll snap on the web, `snapToInterval` of item width plus gap on device).
 */
export const Snaps: Story = {
  render: (args) => <View style={{width: 320}}><Carousel {...args} /></View>,
  play: async ({canvasElement, step}) => {
    const list = scroller(canvasElement);
    await step('the strip snaps on the x axis and each item is a snap point at its start', async () => {
      await expect(getComputedStyle(list).scrollSnapType).toBe('x mandatory');
      for (const item of canvasElement.querySelectorAll('[role="listitem"] > *')) await expect(getComputedStyle(item).scrollSnapAlign).toBe('start');
    });
    await step('a scroll that stops mid-item settles on the nearest item edge (240 + 8 gap)', async () => {
      /* The strip is narrower than its five items, so there is room to scroll (else the check below is vacuous). */
      await expect(list.scrollWidth - list.clientWidth).toBeGreaterThan(248);
      list.scrollLeft = 200;
      await waitFor(() => expect(list.scrollLeft).toBe(248));
      list.scrollLeft = 120;
      await waitFor(() => expect(list.scrollLeft).toBe(0));
    });
  },
};

/** The uncontained variant scrolls freely, as M3 specifies: no snap. */
export const UncontainedScrollsFreely: Story = {
  args: {variant: 'uncontained'},
  play: async ({canvasElement}) => {
    await expect(getComputedStyle(scroller(canvasElement)).scrollSnapType).toBe('none');
  },
};
