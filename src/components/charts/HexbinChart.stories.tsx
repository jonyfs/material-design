import {expect, waitFor, within} from 'storybook/test';
import {expectEmptyRoot} from '../../testing/expectChartEmpty';
import {expectFiniteChart} from '../../testing/expectFiniteChart';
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
const spread = (el: HTMLElement, a: 'cx' | 'cy') => { const v = [...el.querySelectorAll('circle')].map(c => Number(c.getAttribute(a))); return Math.max(...v) - Math.min(...v); };
/**
 * Scores far from zero use the plot: with zero forced into the domain, 1000..1010 bunched every point into
 * a sliver at the edge.
 */
export const QuadrantNarrowRange: Story = {
  render: () => <QuadrantChart title="Scores" points={[{label: 'A', x: 1000, y: 50}, {label: 'B', x: 1010, y: 60}, {label: 'C', x: 1004, y: 55}]} />,
  play: async ({canvasElement}) => {
    await waitFor(() => expect(canvasElement.querySelectorAll('circle')).toHaveLength(3));
    const w = Number(canvasElement.querySelector('svg')!.getAttribute('width'));
    await expect(spread(canvasElement, 'cx')).toBeGreaterThan(w / 2);
    await expect(spread(canvasElement, 'cy')).toBeGreaterThan(100);
  },
};
/** One point (and so an empty range) still draws at finite coordinates. */
export const QuadrantSinglePoint: Story = {
  render: () => <QuadrantChart title="One item" points={[{label: 'Only', x: 7, y: 7}]} />,
  play: async ({canvasElement}) => { await expectFiniteChart(canvasElement); },
};
/** Edge hexagons are drawn whole: points on the border of the range binned to cells that hung off the SVG. */
export const HexbinEdges: Story = {
  args: {points: [{x: 0, y: 0}, {x: 100, y: 100}, {x: 0, y: 100}, {x: 100, y: 0}, {x: 50, y: 50}], radius: 14},
  play: async ({canvasElement}) => {
    await waitFor(() => expect(canvasElement.querySelectorAll('path').length).toBe(5));
    const svg = canvasElement.querySelector('svg')!;
    const box = svg.getBoundingClientRect();
    for (const p of svg.querySelectorAll('path')) {
      const r = p.getBoundingClientRect();
      await expect(r.left).toBeGreaterThanOrEqual(box.left - 0.5);
      await expect(r.top).toBeGreaterThanOrEqual(box.top - 0.5);
      await expect(r.right).toBeLessThanOrEqual(box.right + 0.5);
      await expect(r.bottom).toBeLessThanOrEqual(box.bottom + 0.5);
    }
  },
};
export const QuadrantEmpty: Story = {render: () => <QuadrantChart points={[]} />};
export const Voronoi: Story = {render: () => <VoronoiChart points={quadrantPoints} title="Coverage zones" />};
export const VoronoiEmpty: Story = {render: () => <VoronoiChart points={[]} />};
export const Matrix: Story = {render: () => <MatrixChart nodes={people} links={chordLinks} title="Adjacency matrix" />};
export const MatrixEmpty: Story = {render: () => <MatrixChart nodes={[]} links={[]} />};
