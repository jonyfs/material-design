import {View} from '../../rn';
import {expect, waitFor} from 'storybook/test';
import {expectEmptyNested} from '../../testing/expectChartEmpty';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {StackedAreaChart, StreamGraph, StepLineChart, RangeAreaChart, CalendarHeatmap} from './StackedAreaChart';
import {stackedSeries, stackedLabels, rangeBand, months, calendarValues, manyPointsSeries, manyLabels} from './sampleData';

const meta = {
  title: 'Charts/StackedAreaChart',
  tags: ['autodocs'],
  component: StackedAreaChart,
  args: {series: stackedSeries, labels: stackedLabels, height: 180, normalise: false, curve: 'smooth', unit: 'k', title: 'Visits by channel'},
  argTypes: {
    normalise: {control: 'boolean'},
    curve: {control: 'select', options: ['linear', 'smooth']},
    height: {control: {type: 'number', min: 100, max: 480, step: 10}},
    unit: {control: 'text'},
    title: {control: 'text'},
  },
} satisfies Meta<typeof StackedAreaChart>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Normalised: Story = {args: {normalise: true}};
export const Linear: Story = {args: {curve: 'linear'}};
export const ManyPoints: Story = {args: {series: [...manyPointsSeries, {label: 'Mobile', data: manyPointsSeries[0].data.map(v => v * 0.6)}], labels: manyLabels}};
export const Empty: Story = {args: {series: [], labels: []}, play: async ({canvasElement}) => { await expectEmptyNested(canvasElement); }};

export const Stream: Story = {render: () => <StreamGraph series={stackedSeries} labels={stackedLabels} title="Stream graph" />};
export const StreamEmpty: Story = {render: () => <StreamGraph series={[]} labels={[]} />};
export const StepLine: Story = {render: () => <StepLineChart series={stackedSeries} labels={stackedLabels} title="Step line" />};
/** `points` marks each sample: one dot per value per series. */
export const StepLineMiddle: Story = {
  render: () => <StepLineChart series={stackedSeries} labels={stackedLabels} align="middle" points />,
  play: async ({canvasElement}) => {
    const n = stackedSeries.reduce((sum, s) => sum + s.data.length, 0);
    await waitFor(() => expect(canvasElement.querySelectorAll('circle').length).toBe(n));
  },
};
export const StepLineEmpty: Story = {render: () => <StepLineChart series={[]} labels={[]} />};
export const RangeArea: Story = {render: () => <RangeAreaChart band={rangeBand} labels={months.slice(0, 6)} title="Forecast with interval" />};
export const RangeAreaEmpty: Story = {render: () => <RangeAreaChart labels={[]} />};
export const Calendar: Story = {render: () => <CalendarHeatmap values={calendarValues} weeks={26} title="Contributions" />};
export const CalendarMondayStart: Story = {render: () => <CalendarHeatmap values={calendarValues} weeks={20} cell={16} startWeekday={1} accent="tertiary" />};
export const CalendarEmpty: Story = {render: () => <CalendarHeatmap values={[]} />};

/** Narrow container (240px): labels thin or wrap and nothing runs outside the box. */
export const Narrow: Story = {
  render: (args) => <View style={{width: 240}}><StackedAreaChart {...args} /></View>,
};
