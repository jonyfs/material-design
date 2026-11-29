import React from 'react';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {View, Text} from '../../rn';
import {useTheme} from '../../theme/ThemeContext';
import {VerticalDragHandle} from './VerticalDragHandle';
import {rtl} from './storyFrames';

const meta = {
  title: 'Navigation/VerticalDragHandle',
  component: VerticalDragHandle,
  tags: ['autodocs'],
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
export const Disabled: Story = {args: {disabled: true}, render: (args) => <Panes {...args} />};
export const Rtl: Story = {decorators: [rtl], render: (args) => <Panes {...args} />};
