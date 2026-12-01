import {expect, within} from 'storybook/test';
import {expectEmptyRoot} from '../../testing/expectChartEmpty';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {LollipopChart, DumbbellChart, SlopeChart, BumpChart, ParetoChart, PopulationPyramidChart, TornadoChart} from './LollipopChart';
import {rankRows, longRankRows, manyRankRows, lollipopChangeRows, slopeSeries, paretoRows, pyramidRows, accentControl} from './sampleData';

const meta = {
  title: 'Charts/LollipopChart',
  tags: ['autodocs'],
  component: LollipopChart,
  args: {rows: rankRows, unit: '%', sort: true, accent: 'primary', title: 'Satisfaction by city'},
  argTypes: {
    accent: accentControl,
    sort: {control: 'boolean'},
    height: {control: {type: 'number', min: 100, max: 600, step: 10}},
    unit: {control: 'text'},
    title: {control: 'text'},
  },
} satisfies Meta<typeof LollipopChart>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Unsorted: Story = {args: {sort: false}};
export const LongLabels: Story = {args: {rows: longRankRows}};
export const ManyPoints: Story = {args: {rows: manyRankRows, height: 520}};
/** No data: a message instead of an empty box that looks like a failed render. */
export const Empty: Story = {
  args: {rows: []},
  play: async ({canvasElement, args}) => {
    await expectEmptyRoot(canvasElement, args.title);
    await expect(within(canvasElement).getByText('No data to show')).toBeVisible();
  },
};

export const Dumbbell: Story = {render: () => <DumbbellChart rows={lollipopChangeRows} fromLabel="Q1" toLabel="Q2" improveWhen="up" title="Rating change" />};
export const DumbbellEmpty: Story = {render: () => <DumbbellChart rows={[]} />};
export const Slope: Story = {render: () => <SlopeChart series={slopeSeries} stops={['2022', '2023', '2024', '2025']} title="Score by year" />};
export const SlopeEmpty: Story = {render: () => <SlopeChart series={[]} stops={[]} />};
export const Bump: Story = {render: () => <BumpChart series={slopeSeries} stops={['2022', '2023', '2024', '2025']} title="Rank by year" />};
export const Pareto: Story = {render: () => <ParetoChart rows={paretoRows} threshold={80} title="Bug reports by cause" />};
export const ParetoEmpty: Story = {render: () => <ParetoChart rows={[]} />};
export const PopulationPyramid: Story = {render: () => <PopulationPyramidChart rows={pyramidRows} leftLabel="Women" rightLabel="Men" unit="%" title="Age distribution" />};
export const PyramidEmpty: Story = {render: () => <PopulationPyramidChart rows={[]} />};
export const Tornado: Story = {render: () => <TornadoChart rows={[{label: 'Price', left: 12, right: 18}, {label: 'Volume', left: 9, right: 14}, {label: 'Churn', left: 16, right: 6}]} leftLabel="Downside" rightLabel="Upside" title="Sensitivity" />};
