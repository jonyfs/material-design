import React from 'react';
import {expectSliderTones} from '../../testing/expectDisabledTones';
import {withToneProbes} from '../../testing/ToneProbes';
import {expect, within} from 'storybook/test';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {View, Text} from '../../rn';
import {useTheme} from '../../theme/ThemeContext';
import {VerticalSlider} from './VerticalSlider';
import {rtl} from '../navigation/storyFrames';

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

export const Default: Story = {render: (args) => <Live {...args} />};
export const Stepped: Story = {args: {step: 20, value: 60}, render: (args) => <Live {...args} />};

export const Disabled: Story = {
  args: {disabled: true}, decorators: [withToneProbes], render: (args) => <Live {...args} />,
  play: async ({canvasElement}) => expectSliderTones(canvasElement, await within(canvasElement).findByRole('slider'), 2, 1),
};
export const Short: Story = {args: {height: 96}, render: (args) => <Live {...args} />};
export const Rtl: Story = {decorators: [rtl], render: (args) => <Live {...args} />};
