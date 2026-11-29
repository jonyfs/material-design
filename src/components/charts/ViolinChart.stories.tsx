import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {ViolinChart, RidgelineChart, DensityChart, BeeswarmChart, ErrorBarChart} from './ViolinChart';
import {violinGroups, errorPoints, normalSamples} from './sampleData';

const meta = {
  title: 'Charts/ViolinChart',
  component: ViolinChart,
  tags: ['autodocs'],
  args: {groups: violinGroups, height: 200, showMedian: true, title: 'Session length by time of day'},
  argTypes: {
    showMedian: {control: 'boolean'},
    height: {control: {type: 'number', min: 100, max: 480, step: 10}},
    title: {control: 'text'},
  },
} satisfies Meta<typeof ViolinChart>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const NoMedian: Story = {args: {showMedian: false}};
export const ManyPoints: Story = {args: {groups: violinGroups.map((g, i) => ({...g, data: normalSamples(2000, 45 + i * 8, 9, i + 1)}))}};
export const LongLabels: Story = {args: {groups: violinGroups.map((g, i) => ({...g, label: ['Early morning commuters', 'Lunch-break browsers', 'Late evening readers'][i]}))}};
export const Empty: Story = {args: {groups: []}};

export const Ridgeline: Story = {render: () => <RidgelineChart groups={violinGroups} title="Ridgeline" />};
export const RidgelineOverlap: Story = {render: () => <RidgelineChart groups={violinGroups} overlap={0.9} />};
export const RidgelineEmpty: Story = {render: () => <RidgelineChart groups={[]} />};
export const Density: Story = {render: () => <DensityChart series={violinGroups} title="Density curves" />};
export const DensityOutline: Story = {render: () => <DensityChart series={violinGroups} fill={false} />};
export const DensityEmpty: Story = {render: () => <DensityChart series={[]} />};
export const Beeswarm: Story = {render: () => <BeeswarmChart groups={violinGroups.map(g => ({...g, data: g.data.slice(0, 40)}))} title="Beeswarm" />};
export const BeeswarmEmpty: Story = {render: () => <BeeswarmChart groups={[]} />};
export const ErrorBar: Story = {render: () => <ErrorBarChart points={errorPoints} title="Estimate with 95% interval" />};
export const ErrorBarSecondary: Story = {render: () => <ErrorBarChart points={errorPoints} accent="secondary" />};
export const ErrorBarEmpty: Story = {render: () => <ErrorBarChart points={[]} />};
