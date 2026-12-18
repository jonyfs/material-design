import {expect, within} from 'storybook/test';
import {expectEmptyRoot} from '../../testing/expectChartEmpty';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {HexbinChart, ContourChart, QuadrantChart, VoronoiChart, MatrixChart} from './HexbinChart';
import {clusterPoints, quadrantPoints, people, chordLinks, accentControl} from './sampleData';

const meta = {
  title: 'Charts/HexbinChart',
  tags: ['autodocs'],
  component: HexbinChart,
  args: {points: clusterPoints, height: 200, radius: 11, accent: 'primary', title: 'Session density'},
  argTypes: {
    accent: accentControl,
    height: {control: {type: 'number', min: 100, max: 480, step: 10}},
    radius: {control: {type: 'number', min: 4, max: 30, step: 1}},
    title: {control: 'text'},
  },
} satisfies Meta<typeof HexbinChart>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Tertiary: Story = {args: {accent: 'tertiary', radius: 16}};
/** No data: a message instead of an empty box that looks like a failed render. */
export const Empty: Story = {
  args: {points: []},
  play: async ({canvasElement, args}) => {
    await expectEmptyRoot(canvasElement, args.title);
    await expect(within(canvasElement).getByText('No data to show')).toBeVisible();
  },
};

export const Contour: Story = {render: () => <ContourChart points={clusterPoints} title="Density contours" />};
export const ContourFine: Story = {render: () => <ContourChart points={clusterPoints} levels={8} grid={34} accent="secondary" />};
export const ContourEmpty: Story = {render: () => <ContourChart points={[]} />};
export const Quadrant: Story = {render: () => <QuadrantChart points={quadrantPoints} xLabel="Effort" yLabel="Impact" quadrantLabels={['Quick wins', 'Big bets', 'Fill-ins', 'Money pits']} midX={50} midY={50} title="Feature prioritisation" />};
/** `xLabel` and `yLabel` name the axes; without them the four regions have no stated dimensions. */
export const QuadrantAxisLabels: Story = {
  render: () => <QuadrantChart points={quadrantPoints} xLabel="Effort" yLabel="Impact" midX={50} midY={50} title="Feature prioritisation" />,
  play: async ({canvasElement}) => {
    await expect(await within(canvasElement).findByText('Effort')).toBeVisible();
    await expect(await within(canvasElement).findByText('Impact')).toBeVisible();
  },
};
export const QuadrantEmpty: Story = {render: () => <QuadrantChart points={[]} />};
export const Voronoi: Story = {render: () => <VoronoiChart points={quadrantPoints} title="Coverage zones" />};
export const VoronoiEmpty: Story = {render: () => <VoronoiChart points={[]} />};
export const Matrix: Story = {render: () => <MatrixChart nodes={people} links={chordLinks} title="Adjacency matrix" />};
export const MatrixEmpty: Story = {render: () => <MatrixChart nodes={[]} links={[]} />};
