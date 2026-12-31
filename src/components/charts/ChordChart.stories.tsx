import {expect, within} from 'storybook/test';
import {expectEmptyRoot} from '../../testing/expectChartEmpty';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {ChordChart, ArcDiagram, NetworkChart, ParallelCoordinatesChart, ScatterMatrixChart} from './ChordChart';
import {people, chordLinks, networkNodes, networkLinks, carDimensions, carRows, matrixRows, matrixDimensions, longLabels} from './sampleData';

const meta = {
  title: 'Charts/ChordChart',
  tags: ['autodocs'],
  component: ChordChart,
  args: {nodes: people, links: chordLinks, size: 220, thickness: 12, title: 'Message volume between teammates'},
  argTypes: {
    size: {control: {type: 'number', min: 120, max: 480, step: 10}},
    thickness: {control: {type: 'number', min: 4, max: 40, step: 1}},
    title: {control: 'text'},
  },
} satisfies Meta<typeof ChordChart>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const LongLabels: Story = {args: {nodes: longLabels, links: [
  {from: longLabels[0], to: longLabels[1], value: 6}, {from: longLabels[1], to: longLabels[2], value: 4},
  {from: longLabels[2], to: longLabels[3], value: 5}, {from: longLabels[3], to: longLabels[4], value: 3},
  {from: longLabels[4], to: longLabels[0], value: 2},
]}};
/** No data: a message instead of an empty box that looks like a failed render. */
export const Empty: Story = {
  args: {nodes: [], links: []},
  play: async ({canvasElement, args}) => {
    await expectEmptyRoot(canvasElement, args.title);
    await expect(within(canvasElement).getByText('No data to show')).toBeVisible();
  },
};

export const Arc: Story = {render: () => <ArcDiagram nodes={people} links={chordLinks} title="Arc diagram" />};
export const ArcEmpty: Story = {
  render: () => <ArcDiagram nodes={[]} links={[]} title="Arc" />,
  play: async ({canvasElement}) => { await expectEmptyRoot(canvasElement, 'Arc'); },
};
export const Network: Story = {render: () => <NetworkChart nodes={networkNodes} links={networkLinks} title="Force-directed network" />};
export const NetworkEmpty: Story = {
  render: () => <NetworkChart nodes={[]} links={[]} title="Network" />,
  play: async ({canvasElement}) => { await expectEmptyRoot(canvasElement, 'Network'); },
};
export const Parallel: Story = {render: () => <ParallelCoordinatesChart dimensions={carDimensions} rows={carRows} title="Vehicles compared" />};
export const ParallelEmpty: Story = {
  render: () => <ParallelCoordinatesChart dimensions={[]} rows={[]} title="Parallel" />,
  play: async ({canvasElement}) => { await expectEmptyRoot(canvasElement, 'Parallel'); },
};
export const ScatterMatrix: Story = {render: () => <ScatterMatrixChart dimensions={matrixDimensions} rows={matrixRows} title="Scatter matrix" />};
export const ScatterMatrixEmpty: Story = {
  render: () => <ScatterMatrixChart dimensions={[]} rows={[]} title="ScatterMatrix" />,
  play: async ({canvasElement}) => { await expectEmptyRoot(canvasElement, 'ScatterMatrix'); },
};
