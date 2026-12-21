import React from 'react';
import {expect, waitFor, within} from 'storybook/test';
import {Animated, Easing} from '../../rn';
import {easing} from '../../theme/easing.js';
import {ThemeContext, useTheme} from '../../theme/ThemeContext';
import {expectDisabledTones} from '../../testing/expectDisabledTones';
import {withToneProbes, toneOf} from '../../testing/ToneProbes';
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

/* A disabled header follows the M3 tones with no root opacity (#210): the text and the chevron are on-surface, each faded once to 38%. */
export const DisabledHeader: Story = {
  args: {items: [{key: 'd', title: 'Disabled section', supporting: 'Unavailable', content: 'Not reachable.', disabled: true}]},
  decorators: [withToneProbes],
  play: async ({canvasElement}) => {
    const head = await within(canvasElement).findByRole('button', {name: /Disabled section/});
    await expectDisabledTones(head, {content: 2});
    for (const text of ['Disabled section', 'Unavailable', 'expand_more']) {
      await expect(getComputedStyle(within(head).getByText(text)).color).toBe(toneOf(canvasElement, 'onSurface'));
    }
  },
};

/** Counts and records `Animated.timing`, which the chevron runs on. */
function recordTimings() {
  const animated = Animated as any;
  const original = animated.timing;
  const configs: any[] = [];
  animated.timing = (value: unknown, config: any) => { configs.push(config); return original(value, config); };
  return {configs, restore: () => { animated.timing = original; }};
}
const chevronOf = (head: HTMLElement) => within(head).getByText('expand_more').parentElement as HTMLElement;
const turned = (head: HTMLElement) => Math.round(new DOMMatrix(getComputedStyle(chevronOf(head)).transform).a) === -1;

/** The chevron turns on the theme's duration and the standard easing curve. */
export const ChevronMotion: Story = {
  tags: ['!autodocs'],
  globals: {motion: 'full'},
  decorators: [(Story) => {
    const theme = useTheme();
    const duration = {...theme.motion.duration, short4: 321};
    return <ThemeContext.Provider value={{...theme, motion: {...theme.motion, duration}}}><Story /></ThemeContext.Provider>;
  }],
  play: async ({canvasElement}) => {
    const head = await within(canvasElement).findByRole('button', {name: /Returns/});
    const probe = recordTimings();
    try {
      head.click();
      await waitFor(() => expect(turned(head)).toBe(true));
      await expect(probe.configs).toHaveLength(1);
      await expect(probe.configs[0].duration).toBe(321);
      const standard = easing('standard', Easing);
      for (const t of [0.2, 0.5, 0.8]) await expect(probe.configs[0].easing(t)).toBeCloseTo(standard(t), 5);
    } finally {
      probe.restore();
    }
  },
};

/** Reduced motion: turning is spatial, so the chevron is at its end with no animation. */
export const ChevronReducedMotion: Story = {
  globals: {motion: 'reduced'},
  play: async ({canvasElement}) => {
    const head = await within(canvasElement).findByRole('button', {name: /Returns/});
    const probe = recordTimings();
    try {
      head.click();
      await waitFor(() => expect(turned(head)).toBe(true));
      await expect(probe.configs).toHaveLength(0);
    } finally {
      probe.restore();
    }
  },
};
