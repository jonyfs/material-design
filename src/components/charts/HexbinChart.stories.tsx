import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {HexbinChart, ContourChart, QuadrantChart, VoronoiChart, MatrixChart} from './HexbinChart';
import {clusterPoints, quadrantPoints, people, chordLinks, accentControl} from './sampleData';

const meta = {
  title: 'Charts/HexbinChart',
  component: HexbinChart,
  tags: ['autodocs'],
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
export const Empty: Story = {args: {points: []}};

export const Contour: Story = {render: () => <ContourChart points={clusterPoints} title="Density contours" />};
export const ContourFine: Story = {render: () => <ContourChart points={clusterPoints} levels={8} grid={34} accent="secondary" />};
export const ContourEmpty: Story = {render: () => <ContourChart points={[]} />};
export const Quadrant: Story = {render: () => <QuadrantChart points={quadrantPoints} xLabel="Effort" yLabel="Impact" quadrantLabels={['Quick wins', 'Big bets', 'Fill-ins', 'Money pits']} midX={50} midY={50} title="Feature prioritisation" />};
export const QuadrantEmpty: Story = {render: () => <QuadrantChart points={[]} />};
export const Voronoi: Story = {render: () => <VoronoiChart points={quadrantPoints} title="Coverage zones" />};
export const VoronoiEmpty: Story = {render: () => <VoronoiChart points={[]} />};
export const Matrix: Story = {render: () => <MatrixChart nodes={people} links={chordLinks} title="Adjacency matrix" />};
export const MatrixEmpty: Story = {render: () => <MatrixChart nodes={[]} links={[]} />};
