import {expect, within} from 'storybook/test';
import {View} from '../../rn';
import {expectEmptyNested} from '../../testing/expectChartEmpty';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {LineChart, AreaChart, Sparkline} from './LineChart';
import {revenueSeries, months, manyPointsSeries, manyLabels, sparkData} from './sampleData';

const meta = {
  title: 'Charts/LineChart',
  tags: ['autodocs'],
  component: LineChart,
  args: {
    series: revenueSeries, labels: months, height: 180, area: false, curve: 'linear', points: false,
    grid: true, axis: true, baseline: 'zero', distinguishBy: 'color+dash', unit: 'k', title: 'Monthly revenue',
  },
  argTypes: {
    curve: {control: 'select', options: ['linear', 'smooth']},
    baseline: {control: 'select', options: ['zero', 'auto']},
    distinguishBy: {control: 'select', options: ['color', 'color+dash']},
    area: {control: 'boolean'},
    points: {control: 'boolean'},
    grid: {control: 'boolean'},
    axis: {control: 'boolean'},
    height: {control: {type: 'number', min: 80, max: 480, step: 10}},
    unit: {control: 'text'},
    title: {control: 'text'},
  },
} satisfies Meta<typeof LineChart>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Smooth: Story = {args: {curve: 'smooth', points: true}};
export const AutoBaseline: Story = {args: {baseline: 'auto'}};
export const ColorOnly: Story = {args: {distinguishBy: 'color'}};
export const ManyPoints: Story = {args: {series: manyPointsSeries, labels: manyLabels, title: 'Daily active users'}};
export const LongLabels: Story = {args: {labels: months.map(m => `${m} fiscal period`)}};
/**
 * A narrow range away from zero: the y labels need a decimal ("1002.5"), and the gutter is sized for the labels
 * it prints. It was sized for "1k", so every label was clipped to "10…".
 */
export const NarrowRangeAxis: Story = {
  args: {series: [{label: 'Index', data: [1000, 1004, 1003, 1008, 1010]}], labels: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'], baseline: 'auto', unit: '', title: 'Index level'},
  play: async ({canvasElement}) => {
    const label = await within(canvasElement).findByText('1002.5');
    await expect(label.scrollWidth).toBeLessThanOrEqual(label.clientWidth);
  },
};
export const Empty: Story = {args: {series: [], labels: []}, play: async ({canvasElement}) => { await expectEmptyNested(canvasElement); }};

export const Area: Story = {render: () => <AreaChart series={revenueSeries} labels={months} curve="smooth" title="Monthly revenue" />};
export const AreaEmpty: Story = {render: () => <AreaChart series={[]} labels={[]} />};
export const SparklineDefault: Story = {render: () => <Sparkline data={sparkData} />};
export const SparklineLine: Story = {render: () => <Sparkline data={sparkData} area={false} width={160} height={48} accent="tertiary" />};
export const SparklineError: Story = {render: () => <Sparkline data={[14, 12, 13, 9, 8, 6, 7, 4]} accent="error" />};
export const SparklineEmpty: Story = {render: () => <Sparkline data={[]} />};

/** Locks the narrow case: labels thin out and the y gutter holds, instead of every label wrapping or overlapping. */
export const Narrow: Story = {
  render: (args) => <View style={{width: 240}}><LineChart {...args} /></View>,
};
/** Large values print compactly (1.2k, not 1200) so the gutter stays small. */
export const LargeValues: Story = {args: {series: revenueSeries.map(s => ({...s, data: s.data.map(v => v * 1000)})), labels: months, unit: ''}};
/** Right-to-left: the plot keeps its data order while the surrounding layout mirrors. */
export const RightToLeft: Story = {
  render: (args) => <View style={{direction: 'rtl'}}><LineChart {...args} /></View>,
};
