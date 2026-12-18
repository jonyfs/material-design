import React from 'react';
import {expectStateLayers} from '../../testing/expectStateLayer';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {View} from '../../rn';
import {expectDisabledTones} from '../../testing/expectDisabledTones';
import {withToneProbes, toneOf} from '../../testing/ToneProbes';
import {Radio} from './Radio';
import {expect, waitFor, within} from 'storybook/test';
import {TextScaleContext} from '../TouchTarget';
import {expectHitTarget} from '../../testing/expectHitTarget';

const meta = {
  title: 'Forms/Radio',
  tags: ['autodocs'],
  component: Radio,
  args: {selected: false, disabled: false, error: false, accessibilityLabel: 'Option'},
  argTypes: {selected: {control: 'boolean'}, disabled: {control: 'boolean'}, error: {control: 'boolean'}},
  render: (args) => {
    const [s, setS] = React.useState(!!args.selected);
    React.useEffect(() => setS(!!args.selected), [args.selected]);
    return <Radio {...args} selected={s} onSelect={() => setS(true)} />;
  },
} satisfies Meta<typeof Radio>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Selected: Story = {args: {selected: true}};
export const Error: Story = {args: {error: true}};
export const ErrorSelected: Story = {args: {error: true, selected: true}};
/* Disabled follows the M3 tones with no root opacity (#210): ring and dot are on-surface, faded once to 38%. */
const disabledRing = async (canvasElement: HTMLElement) => {
  const radio = within(canvasElement).getByRole('radio');
  const {content} = await expectDisabledTones(radio, {content: 1});
  await expect(getComputedStyle(content[0]).borderTopColor).toBe(toneOf(canvasElement, 'onSurface'));
  return content[0];
};
export const Disabled: Story = {
  args: {disabled: true}, decorators: [withToneProbes],
  play: async ({canvasElement}) => { await disabledRing(canvasElement); },
};
export const DisabledSelected: Story = {
  args: {disabled: true, selected: true}, decorators: [withToneProbes],
  play: async ({canvasElement}) => {
    const ring = await disabledRing(canvasElement);
    await expect(getComputedStyle(ring.firstElementChild as HTMLElement).backgroundColor).toBe(toneOf(canvasElement, 'onSurface'));
  },
};
export const DisabledError: Story = {
  args: {disabled: true, error: true, selected: true}, decorators: [withToneProbes],
  play: async ({canvasElement}) => { await disabledRing(canvasElement); },
};
export const Group: Story = {
  argTypes: {selected: {control: false}},
  render: (args) => {
    const [v, setV] = React.useState('b');
    return (
      <View accessibilityRole="radiogroup" style={{flexDirection: 'row', gap: 16}}>
        {['a', 'b', 'c'].map((k) => (
          <Radio key={k} disabled={args.disabled} error={args.error} selected={v === k} onSelect={() => setV(k)} accessibilityLabel={'Option ' + k} />
        ))}
      </View>
    );
  },
};

const atScale = (scale: number) => (Story: React.ComponentType) => <TextScaleContext.Provider value={scale}><View style={{padding: 72}}><Story /></View></TextScaleContext.Provider>;

/** The radio reaches 48dp square; the 4dp cap per side keeps a stacked list from overlapping, so 200% text stays at 48dp. Measured with real hit tests (web). */
export const HitTarget: Story = {
  decorators: [atScale(1)],
  play: async ({canvasElement}) => {
    expectHitTarget((await within(canvasElement).findByRole('radio', {name: 'Option'})), {height: 48, width: 48});
  },
};
export const HitTarget200: Story = {
  decorators: [atScale(2)],
  play: async ({canvasElement}) => {
    expectHitTarget((await within(canvasElement).findByRole('radio', {name: 'Option'})), {height: 48, width: 48});
  },
};

/** Web: hover, focus and press tint the control with the state-layer tokens (hover 0.08, focus 0.10, pressed 0.10). */
export const StateLayers: Story = {
  play: async ({canvasElement}) => {
    await waitFor(() => expect(canvasElement.querySelectorAll('[role="radio"]').length).toBeGreaterThan(0));
    await expectStateLayers(canvasElement.querySelectorAll<HTMLElement>('[role="radio"]')[0], {radius: 20});
  },
};
