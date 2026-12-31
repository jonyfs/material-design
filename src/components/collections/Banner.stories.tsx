import React from 'react';
import {View} from '../../rn';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {expect, fn, userEvent, waitFor, within, spyOn} from 'storybook/test';
import {asIOS} from '../../testing/asIOS';
import {Button} from '../buttons/Button';
import {Banner} from './Banner';
import {contrastRatio} from '../stateLayer-core.js';

const meta = {
  title: 'Collections/Banner',
  tags: ['autodocs'],
  component: Banner,
  parameters: {a11y: {test: 'error'}},
  args: {tone: 'info', title: 'Update available', children: 'A new version is ready to install.'},
  argTypes: {tone: {control: 'select', options: ['info', 'success', 'warning', 'error']}},
} satisfies Meta<typeof Banner>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Success: Story = {args: {tone: 'success', title: 'Saved', children: 'Your changes were saved.'}};
export const Warning: Story = {args: {tone: 'warning', title: 'Storage almost full', children: 'You have used 95% of your space.'}};
export const ErrorTone: Story = {args: {tone: 'error', title: 'Payment failed', children: 'Check your card details.'}};
export const WithActions: Story = {
  args: {actions: [{label: 'Later'}, {label: 'Update'}], onDismiss: () => {}},
};
export const LongText: Story = {
  args: {
    tone: 'warning', title: 'Your subscription renews automatically in 3 days unless you change your plan', onDismiss: () => {},
    children: 'We will charge the card ending in 4242. You can switch plans, update your card or cancel from billing settings at any time before then.',
    actions: [{label: 'Change plan'}, {label: 'Update payment method'}],
  },
};

/** The accessible name of the dismiss button can be replaced; the English default stays. */
export const DismissLabelOverride: Story = {
  args: {onDismiss: () => {}, dismissLabel: 'Close notice'},
  play: async ({canvasElement}) => {
    await expect(await within(canvasElement).findByRole('button', {name: 'Close notice'})).toBeTruthy();
  },
};

const TONES = ['info', 'success', 'warning', 'error'] as const;
/** The painted colours of one tone's title, action label and container. */
function painted(canvas: {getByText: (text: string) => HTMLElement}, tone: string) {
  const title = canvas.getByText(`Title, ${tone}`);
  return {
    words: getComputedStyle(title).color,
    label: getComputedStyle(canvas.getByText(`Open, ${tone}`)).color,
    ground: getComputedStyle(title.closest('[role="status"], [role="alert"]')!).backgroundColor,
  };
}
/**
 * Action labels are small text on the tone's container. In the citron light theme `primary` is under 4.5:1 on all four,
 * so each action takes the colour of the words.
 */
export const ActionContrast: Story = {
  globals: {theme: 'citron'},
  render: () => (
    <View style={{gap: 8}}>
      {TONES.map((tone) => <Banner key={tone} tone={tone} title={`Title, ${tone}`} actions={[{label: `Open, ${tone}`, onPress: fn()}]} />)}
    </View>
  ),
  play: async ({canvas}) => {
    for (const tone of TONES) {
      const {words, label, ground} = painted(canvas, tone);
      await expect(contrastRatio(label, ground), tone).toBeGreaterThanOrEqual(4.5);
      await expect(label, tone).toBe(words);
    }
  },
};
/** In the dark theme `primary` can be read on the `info` surface, pressed too, so that action keeps the accent. */
export const ActionContrastDark: Story = {
  ...ActionContrast,
  globals: {theme: 'citron', mode: 'dark'},
  play: async ({canvas}) => {
    for (const tone of TONES) {
      const {words, label, ground} = painted(canvas, tone);
      await expect(contrastRatio(label, ground), tone).toBeGreaterThanOrEqual(4.5);
      if (tone === 'info') await expect(label, tone).not.toBe(words);
      else await expect(label, tone).toBe(words);
    }
  },
};

let errors: ReturnType<typeof spyOn>;
/* #232: two actions with the same label must not collide on a React key (React warns and may drop one). */
export const DuplicateActionLabels: Story = {
  args: {actions: [{label: 'Open'}, {label: 'Open'}]},
  beforeEach: () => { errors = spyOn(console, 'error'); return () => errors.mockRestore(); },
  play: async ({canvasElement}) => {
    await expect(within(canvasElement).getAllByRole('button', {name: 'Open'})).toHaveLength(2);
    const keyWarnings = errors.mock.calls.filter((c: unknown[]) => String(c[0]).includes('same key'));
    await expect(keyWarnings).toHaveLength(0);
  },
};

function AnnounceDemo() {
  const [step, setStep] = React.useState(0);
  return (
    <View style={{gap: 16}}>
      <Button onPress={() => setStep((n) => n + 1)}>Advance</Button>
      {step > 0 ? <Banner tone="info" title="Sync paused">{step > 1 ? 'Changes stay on this device.' : 'Waiting for a connection.'}</Banner> : null}
      {step > 2 ? <Banner tone="error" title="Payment failed">Check your card details.</Banner> : null}
    </View>
  );
}
/**
 * iOS has no live regions, so the banner is spoken there: each time its text changes, and an `error` banner also when
 * it appears, as its `alert` role is on the web. Any other tone that is new on the screen stays silent.
 */
export const SpokenOnIOS: Story = {
  tags: ['!autodocs'],
  render: () => <AnnounceDemo />,
  play: async ({canvasElement}) => {
    const advance = within(canvasElement).getByRole('button', {name: 'Advance'});
    await asIOS(async (said) => {
      await userEvent.click(advance);
      await within(canvasElement).findByText('Waiting for a connection.');
      await expect(said).toEqual([]);
      await userEvent.click(advance);
      await waitFor(() => expect(said).toEqual(['Sync paused. Changes stay on this device.']));
      await userEvent.click(advance);
      await waitFor(() => expect(said).toEqual(['Sync paused. Changes stay on this device.', 'Payment failed. Check your card details.']));
    });
  },
};
