import React from 'react';
import {expectSliderTones} from '../../testing/expectDisabledTones';
import {withToneProbes} from '../../testing/ToneProbes';
import {expect, waitFor, within} from 'storybook/test';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {View, Text} from '../../rn';
import {useTheme} from '../../theme/ThemeContext';
import {VerticalSlider} from './VerticalSlider';
import {rtl} from '../navigation/storyFrames';
import {screenReaderAction} from '../../testing/screenReaderAction';
import {expectFocusRing} from '../../testing/expectStateLayer';
import {expectTrackGap, nearestSegment} from '../../testing/expectTrackGap';

const meta = {
  title: 'Forms/VerticalSlider',
  tags: ['autodocs'],
  component: VerticalSlider,
  args: {value: 40, min: 0, max: 100, height: 200, disabled: false, accessibilityLabel: 'Volume'},
  argTypes: {
    value: {control: {type: 'range', min: 0, max: 100, step: 1}},
    step: {control: 'number'},
    height: {control: {type: 'range', min: 96, max: 320, step: 8}},
    disabled: {control: 'boolean'},
    onValueChange: {action: 'valueChange'},
    onSlidingComplete: {action: 'slidingComplete'},
  },
} satisfies Meta<typeof VerticalSlider>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Holds its own value for dragging, and takes the `value` control back whenever that changes. */
function Live(args: React.ComponentProps<typeof VerticalSlider>) {
  const {colors, typescale} = useTheme();
  const [v, setV] = React.useState(args.value ?? 0);
  React.useEffect(() => setV(args.value ?? 0), [args.value]);
  return (
    <View style={{alignItems: 'center', gap: 8}}>
      <VerticalSlider {...args} value={v} onValueChange={(n) => { setV(n); args.onValueChange?.(n); }} />
      <Text style={[typescale.labelLarge, {color: colors.onSurface}]}>{Math.round(v)}</Text>
    </View>
  );
}

function Neighbour() {
  const {colors, typescale} = useTheme();
  return <View style={{flex: 1, padding: 12, backgroundColor: colors.surfaceContainerHigh}}><Text style={[typescale.bodyMedium, {color: colors.onSurface}]}>Applies to every speaker in the living room, and to the kitchen when both are grouped.</Text></View>;
}

export const Default: Story = {render: (args) => <Live {...args} />};
export const Stepped: Story = {args: {step: 20, value: 60}, render: (args) => <Live {...args} />};

export const Disabled: Story = {
  args: {disabled: true}, decorators: [withToneProbes], render: (args) => <Live {...args} />,
  play: async ({canvasElement}) => expectSliderTones(canvasElement, await within(canvasElement).findByRole('slider'), 2, 1),
};
export const Short: Story = {args: {height: 96}, render: (args) => <Live {...args} />};
export const Rtl: Story = {decorators: [rtl], render: (args) => <Live {...args} />};

/** The screen-reader swipe up and down: the increment and decrement actions move one step and stop at the ends. */
export const ScreenReaderActions: Story = {
  args: {value: 90, step: 10}, render: (args) => <Live {...args} />,
  play: async ({canvas}) => {
    const slider = await canvas.findByRole('slider', {name: 'Volume'});
    screenReaderAction(slider, 'increment');
    await waitFor(() => expect(slider).toHaveAttribute('aria-valuenow', '100'));
    screenReaderAction(slider, 'decrement');
    await waitFor(() => expect(slider).toHaveAttribute('aria-valuenow', '90'));
  },
};

const labelOf = (slider: HTMLElement) => slider.querySelector<HTMLElement>('[data-slider-label]');
/** Keyboard focus narrows the handle to 2dp, draws the themed ring around it and shows the value beside it. */
export const KeyboardFocus: Story = {
  args: {value: 40}, render: (args) => <Live {...args} />,
  play: async ({canvas, userEvent}) => {
    const slider = await canvas.findByRole('slider', {name: 'Volume'});
    const handle = slider.lastElementChild as HTMLElement;
    await expect(handle.offsetHeight).toBe(4);
    await userEvent.tab();
    await expect(slider).toHaveFocus();
    await waitFor(() => expectFocusRing(slider));
    await expect(handle.offsetHeight).toBe(2);
    await userEvent.keyboard('{ArrowUp}');
    await waitFor(() => expect(labelOf(slider)).toHaveTextContent('41'));
    await waitFor(() => {
      const [l, h] = [labelOf(slider)!.getBoundingClientRect(), handle.getBoundingClientRect()];
      expect(Math.abs(l.top + l.height / 2 - (h.top + h.height / 2))).toBeLessThanOrEqual(1);
      expect(Math.round(l.left - h.right)).toBe(12);
    });
    slider.blur();
    await waitFor(() => expect(labelOf(slider)).toBeNull());
  },
};
/** The label shows while the handle is pressed and goes on release. */
export const ValueLabelWhilePressed: Story = {
  args: {value: 40, formatValue: (n: number) => `${Math.round(n)}%`}, render: (args) => <Live {...args} />,
  play: async ({canvas, userEvent}) => {
    const slider = await canvas.findByRole('slider', {name: 'Volume'});
    const r = slider.getBoundingClientRect();
    const coords = {clientX: r.left + r.width / 2, clientY: r.top + r.height / 2};
    await userEvent.pointer({keys: '[MouseLeft>]', target: slider, coords});
    await waitFor(() => expect(labelOf(slider)).toHaveTextContent(/^\d+%$/));
    await userEvent.pointer({keys: '[/MouseLeft]', target: slider, coords});
    await waitFor(() => expect(labelOf(slider)).toBeNull());
  },
};

/** A card beside the slider never covers the label: the slider is raised while the label shows, and only then. */
export const ValueLabelOverNeighbour: Story = {
  args: {value: 40, valueText: '40 percent'},
  render: (args) => <View style={{flexDirection: 'row', gap: 16, alignItems: 'center'}}><VerticalSlider {...args} /><Neighbour /></View>,
  play: async ({canvas, userEvent}) => {
    const slider = await canvas.findByRole('slider', {name: 'Volume'});
    /* The label is click-through, so hit testing cannot see it: let it be hit for this check. */
    const labelOnTop = () => {
      const label = labelOf(slider)!;
      for (let n: HTMLElement = label; n !== slider; n = n.parentElement!) n.style.pointerEvents = 'auto';
      const r = label.getBoundingClientRect();
      return label.contains(document.elementFromPoint(r.right - 20, r.top + r.height / 2));
    };
    await userEvent.tab();
    await waitFor(() => expect(labelOf(slider)).toHaveTextContent('40 percent'));
    await waitFor(() => expect(labelOnTop()).toBe(true));
    slider.blur();
    await waitFor(() => expect(getComputedStyle(slider).zIndex).toBe('0'));
  },
};

/** M3 leaves 6dp between the handle and the track, so the keyboard ring lies on the page, not across the active track. */
export const TrackGap: Story = {
  args: {value: 40}, render: (args) => <Live {...args} />,
  play: async ({canvas, userEvent}) => {
    const slider = await canvas.findByRole('slider', {name: 'Volume'});
    const handle = slider.lastElementChild as HTMLElement;
    await userEvent.tab();
    await waitFor(async () => {
      const segments = await expectTrackGap(slider, handle);
      await expect(segments).toHaveLength(2);
      await expect(Math.round(nearestSegment(handle, segments))).toBe(6);
    });
  },
};
