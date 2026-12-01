import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {View} from 'react-native';
import {ChartTooltip, ChartHitLayer, ChartHit, useChartSelection, type ChartDatum} from './ChartTooltip';

const describe = (d: ChartDatum) => [d.seriesLabel, d.label, d.value != null ? String(d.value) : null].filter(Boolean).join(' · ');

const meta = {
  title: 'Charts/ChartTooltip',
  tags: ['autodocs'],
  component: ChartTooltip,
  args: {
    active: {d: {seriesLabel: 'Revenue', label: 'Mar', value: 42}, x: 40, y: 70},
    describe,
    width: 320,
  },
  argTypes: {
    width: {control: {type: 'number', min: 0, max: 600, step: 10}},
  },
  decorators: [(Story) => <View style={{height: 120, width: 320}}><Story /></View>],
} satisfies Meta<typeof ChartTooltip>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
/** Near the right edge the tooltip flips to the left of the mark. */
export const FlipsAtEdge: Story = {args: {active: {d: {seriesLabel: 'Revenue', label: 'December', value: 108}, x: 300, y: 70}}};
export const Hidden: Story = {args: {active: null}};

function Demo() {
  const {active, hitProps, describe: desc} = useChartSelection();
  const items = [{label: 'A', value: 10}, {label: 'B', value: 20}, {label: 'C', value: 30}];
  return (
    <View style={{height: 120, width: 320}}>
      <ChartHitLayer>
        {items.map((it, i) => <ChartHit {...hitProps({label: it.label, value: it.value, index: i}, {x: 20 + i * 90, y: 60, w: 60, h: 40})} />)}
      </ChartHitLayer>
      <ChartTooltip active={active} describe={desc} width={320} />
    </View>
  );
}
/** Hover, focus or press one of the invisible hit targets to see the tooltip driven by `useChartSelection`. */
export const WithHook: Story = {render: () => <Demo />};
