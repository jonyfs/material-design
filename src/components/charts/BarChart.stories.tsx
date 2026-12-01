import {View} from '../../rn';
import {expectEmptyNested} from '../../testing/expectChartEmpty';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {BarChart} from './BarChart';
import {quarterSeries, quarters, longLabels, manyPointsSeries, manyLabels} from './sampleData';

const meta = {
  title: 'Charts/BarChart',
  tags: ['autodocs'],
  component: BarChart,
  args: {series: quarterSeries, labels: quarters, height: 180, orientation: 'vertical', stacked: false, grid: true, unit: 'k', title: 'Revenue by quarter'},
  argTypes: {
    orientation: {control: 'select', options: ['vertical', 'horizontal']},
    stacked: {control: 'boolean'},
    grid: {control: 'boolean'},
    height: {control: {type: 'number', min: 80, max: 480, step: 10}},
    unit: {control: 'text'},
    title: {control: 'text'},
  },
} satisfies Meta<typeof BarChart>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Stacked: Story = {args: {stacked: true}};
export const Horizontal: Story = {args: {orientation: 'horizontal', height: 220}};
export const LongLabels: Story = {args: {orientation: 'horizontal', series: [{label: 'Revenue', data: [88, 71, 55, 38, 21]}], labels: longLabels, height: 260}};
export const ManyPoints: Story = {args: {series: manyPointsSeries, labels: manyLabels, grid: false, title: 'Daily active users'}};
export const Empty: Story = {args: {series: [], labels: []}, play: async ({canvasElement}) => { await expectEmptyNested(canvasElement); }};

/** Locks the narrow case: labels thin out and the y gutter holds, instead of every label wrapping or overlapping. */
export const Narrow: Story = {
  render: (args) => <View style={{width: 240}}><BarChart {...args} /></View>,
};
/** Large values print compactly (1.2k, not 1200) so the gutter stays small. */
export const LargeValues: Story = {args: {series: quarterSeries.map(s => ({...s, data: s.data.map(v => v * 1000)})), labels: quarters, unit: ''}};
/** Right-to-left: the plot keeps its data order while the surrounding layout mirrors. */
export const RightToLeft: Story = {
  render: (args) => <View style={{direction: 'rtl'}}><BarChart {...args} /></View>,
};
