import React from 'react';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {View, Text} from '../../rn';
import {useTheme} from '../../theme/ThemeContext';
import {VerticalDragHandle} from './VerticalDragHandle';
import {rtl} from './storyFrames';
import {expect, waitFor, within} from 'storybook/test';
import {expectDisabledTones} from '../../testing/expectDisabledTones';
import {toneOf, withToneProbes} from '../../testing/ToneProbes';

const meta = {
  title: 'Navigation/VerticalDragHandle',
  tags: ['autodocs'],
  component: VerticalDragHandle,
  args: {value: 160, min: 96, max: 240, step: 16, length: 120, disabled: false, accessibilityLabel: 'Resize list pane'},
  argTypes: {
    value: {control: {type: 'range', min: 96, max: 240, step: 1}},
    length: {control: {type: 'range', min: 48, max: 200, step: 4}},
    step: {control: 'number'},
    disabled: {control: 'boolean'},
    onValueChange: {action: 'valueChange'},
    onDragEnd: {action: 'dragEnd'},
  },
} satisfies Meta<typeof VerticalDragHandle>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Two panes with the handle between them. Local size, resynced when the `value` control changes. */
function Panes(args: React.ComponentProps<typeof VerticalDragHandle>) {
  const {colors, typescale} = useTheme();
  const [w, setW] = React.useState(args.value);
  React.useEffect(() => setW(args.value), [args.value]);
  return (
    <View style={{flexDirection: 'row', alignItems: 'center', width: 420, maxWidth: '100%', height: 140}}>
      <View style={{width: w, height: '100%', backgroundColor: colors.surfaceContainer, borderRadius: 16, justifyContent: 'center', padding: 12}}>
        <Text style={[typescale.labelLarge, {color: colors.onSurface}]}>{`List ${Math.round(w)}`}</Text>
      </View>
      <VerticalDragHandle {...args} value={w} onValueChange={(n) => { setW(n); args.onValueChange?.(n); }} />
      <View style={{flex: 1, minWidth: 0, height: '100%', backgroundColor: colors.surfaceContainerHigh, borderRadius: 16, justifyContent: 'center', padding: 12}}>
        <Text style={[typescale.labelLarge, {color: colors.onSurface}]}>Detail</Text>
      </View>
    </View>
  );
}

export const Default: Story = {render: (args) => <Panes {...args} />};
/** Disabled (#210): the bar is onSurface at 38% and the target around it is not faded. */
export const Disabled: Story = {
  args: {disabled: true},
  decorators: [withToneProbes],
  render: (args) => <Panes {...args} />,
  play: async ({canvasElement}) => {
    const {content} = await expectDisabledTones(await within(canvasElement).findByRole('separator'), {content: 1});
    await expect(getComputedStyle(content[0]!).backgroundColor).toBe(toneOf(canvasElement, 'onSurface'));
  },
};
export const Rtl: Story = {decorators: [rtl], render: (args) => <Panes {...args} />};

/** A `dir="rtl"` frame with the React Native flag off: the keys and the drag follow what is on screen. */
export const RtlDomDirection: Story = {
  decorators: [rtl],
  render: (args) => <Panes {...args} />,
  play: async ({canvas, userEvent}) => {
    const handle = await canvas.findByRole('separator');
    handle.focus();
    await userEvent.keyboard('{ArrowLeft}');
    await waitFor(() => expect(handle).toHaveAttribute('aria-valuenow', '176'));
    await userEvent.keyboard('{ArrowRight}');
    await waitFor(() => expect(handle).toHaveAttribute('aria-valuenow', '160'));
    const {left, top} = handle.getBoundingClientRect();
    const at = (x: number) => ({target: handle, coords: {clientX: x, clientY: top + 10, pageX: x, pageY: top + 10}});
    await userEvent.pointer([{keys: '[MouseLeft>]', ...at(left + 24)}, at(left + 4), at(left - 16), {keys: '[/MouseLeft]'}]);
    await waitFor(() => expect(Number(handle.getAttribute('aria-valuenow'))).toBeGreaterThan(160));
  },
};
