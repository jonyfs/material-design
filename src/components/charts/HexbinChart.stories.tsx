import {View} from '../../rn';
import {expect, waitFor, within} from 'storybook/test';
import {expectEmptyRoot} from '../../testing/expectChartEmpty';
import {expectFiniteChart} from '../../testing/expectFiniteChart';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {HexbinChart, ContourChart, QuadrantChart, VoronoiChart, MatrixChart} from './HexbinChart';
import {ThemeProvider} from '../../theme/ThemeProvider';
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
export const ContourEmpty: Story = {
  render: () => <ContourChart points={[]} title="Contour" />,
  play: async ({canvasElement}) => { await expectEmptyRoot(canvasElement, 'Contour'); },
};
export const Quadrant: Story = {render: () => <QuadrantChart points={quadrantPoints} xLabel="Effort" yLabel="Impact" quadrantLabels={['Quick wins', 'Big bets', 'Fill-ins', 'Money pits']} midX={50} midY={50} title="Feature prioritisation" />};
/** `xLabel` and `yLabel` name the axes; without them the four regions have no stated dimensions. */
export const QuadrantAxisLabels: Story = {
  render: () => <QuadrantChart points={quadrantPoints} xLabel="Effort" yLabel="Impact" midX={50} midY={50} title="Feature prioritisation" />,
  play: async ({canvasElement}) => {
    await expect(await within(canvasElement).findByText('Effort')).toBeVisible();
    await expect(await within(canvasElement).findByText('Impact')).toBeVisible();
  },
};
/** A larger `labelSmall` (16/24): the turned axis title gets a box of its line height, inside its gutter (PR #473 N1). */
export const QuadrantLargeAxisLabels: Story = {
  render: () => (
    <ThemeProvider typescale={{labelSmall: {fontSize: 16, lineHeight: 24}}}>
      <QuadrantChart points={quadrantPoints} xLabel="Effort" yLabel="Impact" midX={50} midY={50} />
    </ThemeProvider>
  ),
  play: async ({canvasElement}) => {
    const c = within(canvasElement);
    await waitFor(() => expect(canvasElement.querySelector('svg rect')).not.toBeNull());
    const y = await c.findByText('Impact'), x = c.getByText('Effort');
    const chart = y.parentElement!.getBoundingClientRect(), plot = canvasElement.querySelector('svg rect')!.getBoundingClientRect();
    await expect(y.offsetHeight).toBe(24);
    await expect(y.getBoundingClientRect().left).toBeGreaterThanOrEqual(chart.left);
    await expect(y.getBoundingClientRect().right).toBeLessThanOrEqual(plot.left);
    await expect(x.getBoundingClientRect().top).toBeGreaterThanOrEqual(plot.bottom);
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
/**
 * Values far from zero spread over the plot. Zero was forced into the domain, so x 1000..1010 and y 50..60
 * all binned into one or two cells in a corner.
 */
export const HexbinNarrowRange: Story = {
  args: {radius: 8, title: 'Load vs latency',
    points: Array.from({length: 121}, (_, i) => ({x: 1000 + (i % 11), y: 50 + Math.floor(i / 11)}))},
  play: async ({canvasElement}) => {
    await expectFiniteChart(canvasElement);
    await waitFor(() => expect(canvasElement.querySelectorAll('path').length).toBeGreaterThan(20));
    const w = Number(canvasElement.querySelector('svg')!.getAttribute('width'));
    const xs = [...canvasElement.querySelectorAll('path')].map(p => p.getBoundingClientRect().left);
    await expect(Math.max(...xs) - Math.min(...xs)).toBeGreaterThan(w / 2);
  },
};
export const QuadrantEmpty: Story = {
  render: () => <QuadrantChart points={[]} title="Quadrant" />,
  play: async ({canvasElement}) => { await expectEmptyRoot(canvasElement, 'Quadrant'); },
};
export const Voronoi: Story = {render: () => <VoronoiChart points={quadrantPoints} title="Coverage zones" />};
export const VoronoiEmpty: Story = {
  render: () => <VoronoiChart points={[]} title="Voronoi" />,
  play: async ({canvasElement}) => { await expectEmptyRoot(canvasElement, 'Voronoi'); },
};
export const Matrix: Story = {render: () => <MatrixChart nodes={people} links={chordLinks} title="Adjacency matrix" />};
/**
 * Columns are named too, each label over its own column and printed whole. Only the rows had names, so a
 * filled cell could be read along its row but not up its column.
 */
export const MatrixColumnLabels: Story = {
  render: () => <MatrixChart nodes={people} links={chordLinks} title="Adjacency matrix" />,
  play: async ({canvasElement}) => {
    const rects = [...canvasElement.querySelectorAll('rect')].slice(0, people.length).map(r => r.getBoundingClientRect());
    for (const [i, name] of people.entries()) {
      const els = within(canvasElement).getAllByText(name);
      await expect(els).toHaveLength(2);
      const col = els.find(el => el.closest('[data-testid="matrix-col"]'));
      await expect(col).toBeTruthy();
      await expect(col!.scrollWidth).toBeLessThanOrEqual(col!.clientWidth);
      const box = col!.getBoundingClientRect(), cell = rects[i]!;
      await expect(Math.abs((box.left + box.right) / 2 - (cell.left + cell.right) / 2)).toBeLessThan(2);
      await expect(box.bottom).toBeLessThanOrEqual(cell.top + 0.5);
    }
  },
};
/** Column names of wide glyphs print whole: the header height came from an average glyph width. */
export const MatrixWideColumnLabels: Story = {
  render: () => <MatrixChart nodes={['MWM', 'WWW', 'MMW']} links={[{from: 'MWM', to: 'WWW', value: 2}, {from: 'WWW', to: 'MMW', value: 1}]} title="Wide names" />,
  play: async ({canvasElement}) => {
    for (const name of ['MWM', 'WWW', 'MMW']) {
      const col = within(canvasElement).getAllByText(name).find(el => el.closest('[data-testid="matrix-col"]'));
      await expect(col).toBeTruthy();
      await expect(col!.scrollWidth).toBeLessThanOrEqual(col!.clientWidth);
    }
  },
};
export const MatrixEmpty: Story = {
  render: () => <MatrixChart nodes={[]} links={[]} title="Matrix" />,
  play: async ({canvasElement}) => { await expectEmptyRoot(canvasElement, 'Matrix'); },
};

/** A tall label line grows only the gutters that hold an axis name, so a small chart keeps a plot (PR #499 N1). */
export const QuadrantSmallTallLabels: Story = {
  tags: ['!autodocs'],
  render: () => (
    <ThemeProvider typescale={{labelSmall: {lineHeight: 24}}}>
      <View style={{width: 200}}><QuadrantChart height={64} points={[{x: 1, y: 1}, {x: 3, y: 2}]} xLabel="Effort" yLabel="Value" /></View>
    </ThemeProvider>
  ),
  play: async ({canvasElement}) => {
    await waitFor(async () => { await expect(Number(canvasElement.querySelector('svg rect')?.getAttribute('height'))).toBeGreaterThan(0); });
  },
};

/** A large label font without its own line height still gets a row tall enough for the x name (PR #499 N2). */
export const QuadrantLargeAxisName: Story = {
  tags: ['!autodocs'],
  render: () => (
    <ThemeProvider typescale={{labelSmall: {fontSize: 24}}}>
      <View style={{width: 360}}><QuadrantChart points={[{x: 1, y: 1}, {x: 3, y: 2}]} xLabel="Effort" /></View>
    </ThemeProvider>
  ),
  play: async ({canvas}) => {
    await waitFor(async () => { await expect(canvas.getByText('Effort').getBoundingClientRect().height).toBeGreaterThanOrEqual(29); });
  },
};
