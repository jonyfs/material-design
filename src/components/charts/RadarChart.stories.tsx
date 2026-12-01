import {expectEmptyRoot} from '../../testing/expectChartEmpty';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {RadarChart, PolarAreaChart, HeatmapChart} from './RadarChart';
import {radarAxes, radarSeries, slices, heatMatrix, heatRows, heatCols, longLabels} from './sampleData';

const meta = {
  title: 'Charts/RadarChart',
  tags: ['autodocs'],
  component: RadarChart,
  args: {axes: radarAxes, series: radarSeries, size: 220, max: 100, rings: 4, fill: true, title: 'Product comparison'},
  argTypes: {
    fill: {control: 'boolean'},
    size: {control: {type: 'number', min: 120, max: 480, step: 10}},
    max: {control: {type: 'number', min: 1, max: 1000}},
    rings: {control: {type: 'number', min: 1, max: 10, step: 1}},
    title: {control: 'text'},
  },
} satisfies Meta<typeof RadarChart>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Outline: Story = {args: {fill: false}};
export const LongLabels: Story = {args: {axes: longLabels, series: [{label: 'Score', data: [80, 55, 70, 40, 90]}], size: 300}};
export const Empty: Story = {args: {axes: [], series: []}, play: async ({canvasElement, args}) => { await expectEmptyRoot(canvasElement, args.title); }};

export const PolarArea: Story = {render: () => <PolarAreaChart slices={slices} title="Traffic sources" />};
export const PolarAreaEmpty: Story = {render: () => <PolarAreaChart slices={[]} />};
export const Heatmap: Story = {render: () => <HeatmapChart matrix={heatMatrix} rowLabels={heatRows} colLabels={heatCols} title="Support tickets by hour" />};
export const HeatmapAccent: Story = {render: () => <HeatmapChart matrix={heatMatrix} rowLabels={heatRows} colLabels={heatCols} accent="tertiary" cell={32} gap={4} />};
export const HeatmapEmpty: Story = {render: () => <HeatmapChart matrix={[]} />};
