import React from 'react';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {expect, fn, waitFor, within} from 'storybook/test';
import {View} from '../../rn';
import {expectAllTargets} from '../../testing/expectHitTarget';
import {expectHydrates} from '../../testing/expectHydrates';
import {Banner} from '../collections/Banner';
import {Countdown} from '../collections/Countdown';
import {LinearProgress} from '../collections/LinearProgress';
import {contrastRatio} from '../stateLayer-core.js';
import {HighlightCard} from './HighlightCard';

const meta = {
  title: 'Core/HighlightCard',
  tags: ['autodocs'],
  component: HighlightCard,
  args: {
    overline: 'Next', meta: 'in 12 min', headline: '10:30', title: 'Alex Morgan', supporting: ['Cut and beard, 50 min'],
    footer: ['2 of 8 done, 5 later'],
    actions: [{label: 'Arrived', icon: 'check', onPress: fn()}, {label: 'Open the day', icon: 'calendar_month', onPress: fn()}],
  },
  argTypes: {
    loading: {control: 'boolean'},
    meta: {control: 'text'},
    headingLevel: {control: 'inline-radio', options: [1, 2, 3, 4, 5, 6]},
    children: {control: false},
  },
} satisfies Meta<typeof HighlightCard>;

export default meta;
type Story = StoryObj<typeof meta>;

const box = (n: Element) => n.getBoundingClientRect();
const at = (width: number): Story['decorators'] => [(Story) => <View style={{width}}><Story /></View>];

export const Default: Story = {
  play: async ({canvas, args, userEvent, step}) => {
    await step('the overline is the heading the block is found by', async () => {
      await expect(canvas.getByRole('heading', {level: 2})).toHaveTextContent('Next');
    });
    await step('the headline is the largest text', async () => {
      const size = (text: string) => parseFloat(getComputedStyle(canvas.getAllByText(text)[0]!).fontSize);
      await waitFor(() => expect(getComputedStyle(canvas.getAllByText('10:30')[0]!).opacity).toBe('1'));
      await expect(size('10:30')).toBeGreaterThan(size('Alex Morgan') * 2);
    });
    await step('each action runs its own handler', async () => {
      await userEvent.click(canvas.getByRole('button', {name: 'Open the day'}));
      await expect(args.actions![1]!.onPress).toHaveBeenCalledTimes(1);
      await expect(args.actions![0]!.onPress).not.toHaveBeenCalled();
    });
  },
};

/** The same card later on: other words, another action. */
export const InProgress: Story = {
  args: {overline: 'Now, since 10:31', meta: '16 min', headline: '11:20', actions: [{label: 'Finish', icon: 'check', onPress: fn()}, {label: 'Open the day', onPress: fn()}]},
};

/** Nothing urgent, so no filled button and no headline. */
export const NothingLeft: Story = {
  args: {overline: 'Today, 8 of 8 done', meta: undefined, headline: undefined, title: 'Nothing left for today.', supporting: [], footer: [],
    actions: [{label: 'Open tomorrow', variant: 'outlined', onPress: fn()}]} as Partial<Story['args']>,
};

/** Data that may be old says so in the block, with a way out. */
export const Offline: Story = {
  args: {notice: {icon: 'cloud_off', text: 'Offline. Data from 10:12.', action: {label: 'Try again', onPress: fn()}}},
  play: async ({canvas, args, userEvent}) => {
    await userEvent.click(canvas.getByRole('button', {name: 'Try again'}));
    await expect(args.notice!.action!.onPress).toHaveBeenCalledTimes(1);
  },
};

const FIXED = Date.UTC(2026, 11, 23, 13, 0, 0);
/** Library components put inside read the inverse roles: a clock in `meta`, a bar in the slot. */
export const WithCountdownAndSlot: Story = {
  args: {
    overline: 'Held for you', meta: <Countdown endsAt={FIXED + 292_000} now={() => FIXED} />, headline: '10:30', title: 'Wednesday, December 23',
    children: <LinearProgress value={0.4} accessibilityLabel="Steps done" />,
    footer: [], actions: [{label: 'Confirm', onPress: fn()}, {label: 'Change', variant: 'text', onPress: fn()}],
  },
  play: async ({canvas}) => {
    const clock = getComputedStyle(canvas.getByText('4:52')).color;
    await expect(clock).toBe(getComputedStyle(canvas.getByRole('heading')).color);
  },
};

const TONES = ['info', 'success', 'warning', 'error'] as const;
/** A `Banner` in the slot, in each tone: its words and its buttons are small text on a container. */
export const WithBanners: Story = {
  args: {
    footer: [],
    children: (
      <View style={{gap: 8}}>
        {TONES.map((tone) => (
          <Banner key={tone} tone={tone} title={`Title, ${tone}`} actions={[{label: `Try again, ${tone}`, onPress: fn()}]} onDismiss={fn()} dismissLabel={`Dismiss, ${tone}`}>
            The words of the banner.
          </Banner>
        ))}
      </View>
    ),
  },
  play: async ({canvas}) => {
    for (const tone of TONES) {
      const words = canvas.getByText(`Title, ${tone}`);
      const banner = words.closest('[role="status"], [role="alert"]')!;
      const ground = getComputedStyle(banner).backgroundColor;
      /* The banner's own container shows on the card (#413). */
      await expect(ground, tone).not.toBe(getComputedStyle(canvas.getByRole('heading').parentElement!.parentElement!).backgroundColor);
      for (const text of [words, canvas.getByText(`Try again, ${tone}`)]) {
        await expect(contrastRatio(getComputedStyle(text).color, ground), `${text.textContent}`).toBeGreaterThanOrEqual(4.5);
      }
    }
  },
};
export const WithBannersDark: Story = {...WithBanners, globals: {mode: 'dark'}};

/** Three actions, long words: the row wraps, the filled one stays first, and nothing leaves the card. */
export const LongTextNarrow: Story = {
  args: {
    overline: 'Your next appointment, Saturday, November 28', meta: 'in 4 days', headline: '10:30 in the morning', title: 'Haircut, beard trim and eyebrows with a hot towel',
    supporting: ['with Alexandria Montgomery-Fitzgerald', '1200 Long Avenue Name, Old Harbour District'], footer: ['You can cancel for free until November 27, 10:30.'],
    actions: [{label: 'Reschedule', icon: 'edit_calendar', onPress: fn()}, {label: 'Add to calendar', onPress: fn()}, {label: 'See the details', variant: 'text', onPress: fn()}],
  },
  decorators: at(272)!,
  play: async ({canvas}) => {
    const card = box(canvas.getByRole('heading').parentElement!.parentElement!);
    const buttons = canvas.getAllByRole('button').map(box);
    await expect(buttons).toHaveLength(3);
    for (const b of buttons) await expect(b.right).toBeLessThanOrEqual(card.right);
    await expect(buttons[2]!.top).toBeGreaterThan(buttons[0]!.top);
  },
};
export const LargeText: Story = {
  args: {notice: {icon: 'cloud_off', text: 'Offline. Data from 10:12 this morning.', action: {label: 'Try again', onPress: fn()}}},
  globals: {textScale: '2'}, decorators: at(280)!,
  play: async ({canvas, canvasElement, step}) => {
    await step('48 dp targets that do not overlap', () => expectAllTargets(canvasElement));
    await step('the icon stays beside its words', async () => {
      const words = canvas.getByText(/^Offline/);
      await expect(box(words.previousElementSibling!).right).toBeLessThanOrEqual(box(words).left);
    });
  },
};

/** Still placeholders with the height of the content they stand for: what is below does not move. */
export const Loading: Story = {
  args: {footer: [], loadingLabel: 'Loading the next appointment'},
  render: (args) => (
    <View style={{gap: 16}}>
      <View testID="loading"><HighlightCard {...args} loading /></View>
      <View testID="ready"><HighlightCard {...args} /></View>
    </View>
  ),
  play: async ({canvas}) => {
    const loading = canvas.getByTestId('loading');
    await expect(within(loading).queryAllByRole('button')).toHaveLength(0);
    await expect(loading.querySelector('[aria-busy="true"]')).not.toBeNull();
    await expect(canvas.getByTestId('ready').querySelector('[aria-busy="true"]')).toBeNull();
    await expect(within(loading).getByText('Loading the next appointment')).toBeInTheDocument();
    await waitFor(() => expect(Math.abs(box(loading).height - box(canvas.getByTestId('ready')).height)).toBeLessThanOrEqual(1));
  },
};

export const DisabledAction: Story = {
  args: {actions: [{label: 'Arrived', disabled: true, onPress: fn()}, {label: 'Open the day', disabled: true, onPress: fn()}]},
  play: async ({canvas}) => { for (const b of canvas.getAllByRole('button')) await expect(b).toBeDisabled(); },
};
export const Dark: Story = {globals: {mode: 'dark'}};
export const HighContrast: Story = {globals: {contrast: 'high'}};
export const HighContrastDark: Story = {globals: {contrast: 'high', mode: 'dark'}};
/** A brand whose `inversePrimary` is 4:1 on the inverse surface of the dark theme: the accent moves until small text can be read in it. */
export const LowContrastBrand: Story = {globals: {theme: 'ensign', mode: 'dark'}};

export const RightToLeft: Story = {
  globals: {direction: 'rtl'},
  play: async ({canvas}) => {
    await expect(box(canvas.getByRole('heading')).left).toBeGreaterThan(box(canvas.getByText('in 12 min')).right);
  },
};

export const ServerMarkup: Story = {
  play: async ({args}) => {
    const {markup, unmount} = await expectHydrates(<HighlightCard {...args} />, <HighlightCard {...args} />);
    try { for (const text of ['Next', '10:30', 'Alex Morgan', 'Arrived']) await expect(markup).toContain(text); } finally { unmount(); }
  },
};
