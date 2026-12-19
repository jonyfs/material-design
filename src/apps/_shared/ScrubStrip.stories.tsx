import React from 'react';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {expect, waitFor} from 'storybook/test';
import {View} from '../../rn';
import {ScrubStrip} from './extras';

const HOURS = Array.from({length: 24}, (_, h) => `${String(h).padStart(2, '0')}:00`);
const READINGS = HOURS.map((_, h) => Math.round((1 + Math.sin(h / 3)) * 100) / 100);

function Frame({width, ...props}: React.ComponentProps<typeof ScrubStrip> & {width: number}) {
  return <View style={{width, padding: 16}}><ScrubStrip {...props} /></View>;
}

const meta = {
  title: 'Apps/Foundation/ScrubStrip',
  tags: ['autodocs'],
  component: Frame,
  args: {labels: HOURS, values: READINGS, unit: 'kWh', per: 1, width: 352},
  argTypes: {
    per: {control: {type: 'number', min: 1, max: 24}},
    width: {control: {type: 'range', min: 120, max: 1200, step: 8}},
  },
  render: (args) => <Frame {...args} />,
} satisfies Meta<typeof Frame>;
export default meta;
type Story = StoryObj<typeof meta>;

const hits = (root: HTMLElement) => Array.from(root.querySelectorAll<HTMLElement>('[role="button"]'));

/**
 * #338: 24 hourly readings asked one per block on a phone-width strip (320dp inside the padding) would be blocks of
 * about 13dp. The strip groups more readings per block, so every block is a 48dp target and all readings stay covered.
 */
export const Default: Story = {
  play: async ({canvasElement, args}) => {
    await waitFor(() => expect(hits(canvasElement).length).toBeGreaterThan(0));
    const all = hits(canvasElement);
    for (const el of all) await expect(el.getBoundingClientRect().width, el.getAttribute('aria-label') ?? '').toBeGreaterThanOrEqual(47);
    await expect(all[0]).toHaveAttribute('aria-label', expect.stringMatching(/^00:00 to /));
    await expect(all.at(-1)).toHaveAttribute('aria-label', expect.stringMatching(/ to 23:00/));
    await expect(all.length).toBeLessThan(args.values.length);
  },
};

/** A wide strip keeps the caller's grouping: one reading per block. */
export const WideKeepsPer: Story = {
  args: {width: 1200},
  play: async ({canvasElement, args}) => {
    await waitFor(() => expect(hits(canvasElement)).toHaveLength(args.values.length));
  },
};
