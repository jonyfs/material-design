import {expect, spyOn, waitFor, within} from 'storybook/test';
import {expectFiniteChart} from '../../testing/expectFiniteChart';
import {expectAxisLabels} from '../../testing/expectAxisLabels';
import {expectEmptyRoot} from '../../testing/expectChartEmpty';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {ScatterChart, BubbleChart, HistogramChart, BoxPlotChart} from './ScatterChart';
import {scatterSeries, boxGroups, normalSamples} from './sampleData';

const meta = {
  title: 'Charts/ScatterChart',
  tags: ['autodocs'],
  component: ScatterChart,
  args: {series: scatterSeries, height: 200, grid: true, bubble: false, maxRadius: 18, title: 'Price vs rating'},
  argTypes: {
    grid: {control: 'boolean'},
    bubble: {control: 'boolean'},
    maxRadius: {control: {type: 'number', min: 4, max: 40, step: 1}},
    height: {control: {type: 'number', min: 100, max: 480, step: 10}},
    title: {control: 'text'},
  },
} satisfies Meta<typeof ScatterChart>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Bubble: Story = {args: {bubble: true}};
export const ManyPoints: Story = {args: {series: [{label: 'Samples', points: normalSamples(400, 50, 15, 4).map((x, i) => ({x, y: normalSamples(1, 50, 15, i + 40)[0]}))}]}};
/** No data: a message instead of an empty box that looks like a failed render. */
export const Empty: Story = {
  args: {series: []},
  play: async ({canvasElement, args}) => {
    await expectEmptyRoot(canvasElement, args.title);
    await expect(within(canvasElement).getByText('No data to show')).toBeVisible();
  },
};

export const BubbleComponent: Story = {render: () => <BubbleChart series={scatterSeries} title="Bubble chart" />};
export const Histogram: Story = {render: () => <HistogramChart data={normalSamples(300, 50, 12, 5)} title="Response times" />};
export const HistogramFine: Story = {render: () => <HistogramChart data={normalSamples(300, 50, 12, 5)} bins={30} accent="secondary" />};
export const HistogramEmpty: Story = {
  render: () => <HistogramChart data={[]} title="Histogram" />,
  play: async ({canvasElement}) => { await expectEmptyRoot(canvasElement, 'Histogram'); },
};
export const BoxPlot: Story = {render: () => <BoxPlotChart groups={boxGroups} title="Conversion by variant" />};
/** No groups: the shared empty state as the chart root, not a bare "Box plot. ." label. */
export const BoxPlotEmpty: Story = {
  render: () => <BoxPlotChart groups={[]} />,
  play: async ({canvasElement}) => {
    await expectEmptyRoot(canvasElement);
    await expect(within(canvasElement).getByText('No data to show')).toBeVisible();
  },
};

let boxErrorSpy: ReturnType<typeof spyOn> | undefined;
const watchConsoleErrors = () => {
  boxErrorSpy = spyOn(console, 'error');
  return () => boxErrorSpy?.mockRestore();
};

/**
 * One group has no observations: it has no quantiles, so it is skipped (no stats, no marks, no words in the
 * accessible name) while the other groups keep their slot, colour and axis label. Nothing reads NaN.
 */
export const BoxPlotEmptyGroup: Story = {
  beforeEach: watchConsoleErrors,
  render: () => <BoxPlotChart groups={[{label: 'No data', data: []}, ...boxGroups.slice(0, 1)]} labels={['No data', 'Control']} title="Conversion by variant" />,
  play: async ({canvasElement}) => {
    const chart = within(canvasElement).getByRole('img');
    const name = chart.getAttribute('aria-label') ?? '';
    await expect(name).toMatch(/^Conversion by variant\. Control: median \d/);
    await expect(name).not.toContain('No data:');
    await expect(name).not.toContain('NaN');
    await expect(canvasElement.innerHTML).not.toContain('NaN');
    await expect(boxErrorSpy).not.toHaveBeenCalled();
  },
};

/** Every group is empty: the shared empty state, named by the title then the message. */
export const BoxPlotAllGroupsEmpty: Story = {
  beforeEach: watchConsoleErrors,
  render: () => <BoxPlotChart groups={[{label: 'A', data: []}, {label: 'B', data: []}]} title="Conversion by variant" />,
  play: async ({canvasElement}) => {
    await expectEmptyRoot(canvasElement, 'Conversion by variant');
    await expect(within(canvasElement).getByText('No data to show')).toBeVisible();
    await expect(canvasElement.innerHTML).not.toContain('NaN');
    await expect(boxErrorSpy).not.toHaveBeenCalled();
  },
};

/** The spread of a set of numbers. */
const span = (v: number[]) => Math.max(...v) - Math.min(...v);
const attrs = (el: HTMLElement, sel: string, a: string) => [...el.querySelectorAll(sel)].map(n => Number(n.getAttribute(a)));
const svgW = (el: HTMLElement) => Number(el.querySelector('svg')?.getAttribute('width'));

/**
 * Values far from zero fill the plot and both axes print their values. Zero was forced into the domain, so
 * x 1000..1010 sat in a sliver at the right edge, and the gutters reserved for the axes stayed empty.
 */
export const ScatterNarrowRange: Story = {
  args: {series: [{label: 'Runs', points: [{x: 1000, y: 50}, {x: 1003, y: 58}, {x: 1006, y: 53}, {x: 1010, y: 60}]}], title: 'Load vs latency'},
  play: async ({canvasElement}) => {
    await expectFiniteChart(canvasElement);
    await expect(span(attrs(canvasElement, 'circle', 'cx'))).toBeGreaterThan(svgW(canvasElement) * 0.6);
    await expectAxisLabels(canvasElement, 4);
    await expect(within(canvasElement).getByRole('img').getAttribute('aria-label')).toBe('Load vs latency. 4 points, x from 1000 to 1010, y from 50 to 60.');
  },
};
/** One point, a negative bubble size and a missing coordinate: nothing reads NaN and the bad point is left out. */
export const ScatterDegenerate: Story = {
  args: {bubble: true, series: [{label: 'A', points: [{x: 5, y: 5, r: -4}, {x: NaN, y: 2}]}], title: 'One point'},
  play: async ({canvasElement}) => {
    await expectFiniteChart(canvasElement);
    await expect(canvasElement.querySelectorAll('circle')).toHaveLength(1);
  },
};

/**
 * Bubble mode: every bubble lies inside the drawing, whatever its radius. The axes were padded by 5% of the
 * data range only, so a full-size bubble at the edge of the data (18px) was cut by the svg edge.
 */
export const BubbleEdgesFit: Story = {
  args: {bubble: true, maxRadius: 24, height: 160, title: 'Edge bubbles',
    series: [{label: 'A', points: [{x: 0, y: 0, r: 10}, {x: 100, y: 100, r: 10}, {x: 0, y: 100, r: 10}, {x: 100, y: 0, r: 10}, {x: 50, y: 50, r: 1}]}]},
  play: async ({canvasElement}) => {
    await expectFiniteChart(canvasElement);
    const svg = canvasElement.querySelector('svg') as SVGSVGElement;
    const W = Number(svg.getAttribute('width')), H = Number(svg.getAttribute('height'));
    for (const c of canvasElement.querySelectorAll('circle')) {
      const cx = Number(c.getAttribute('cx')), cy = Number(c.getAttribute('cy')), r = Number(c.getAttribute('r'));
      const sw = Number(c.getAttribute('stroke-width') ?? 0) / 2;
      await expect(cx - r - sw).toBeGreaterThanOrEqual(0);
      await expect(cy - r - sw).toBeGreaterThanOrEqual(0);
      await expect(cx + r + sw).toBeLessThanOrEqual(W);
      await expect(cy + r + sw).toBeLessThanOrEqual(H);
    }
  },
};

/**
 * Bubble mode, one huge bubble in the middle: it fits without any inset, so the small bubbles at the edges keep
 * their place near the plot edge. Every edge was inset by the largest radius, which shrank the plot for nothing.
 */
export const BubbleBigMiddle: Story = {
  args: {bubble: true, maxRadius: 24, height: 160, title: 'Big middle bubble',
    series: [{label: 'A', points: [{x: 0, y: 0, r: 1}, {x: 100, y: 100, r: 1}, {x: 0, y: 100, r: 1}, {x: 100, y: 0, r: 1}, {x: 50, y: 50, r: 100}]}]},
  play: async ({canvasElement}) => {
    await expectFiniteChart(canvasElement);
    const svg = canvasElement.querySelector('svg') as SVGSVGElement;
    const W = Number(svg.getAttribute('width')), H = Number(svg.getAttribute('height'));
    const circles = [...canvasElement.querySelectorAll('circle')].map(c => ({
      cx: Number(c.getAttribute('cx')), cy: Number(c.getAttribute('cy')), r: Number(c.getAttribute('r')),
      sw: Number(c.getAttribute('stroke-width') ?? 0) / 2}));
    for (const {cx, cy, r, sw} of circles) {
      await expect(cx - r - sw).toBeGreaterThanOrEqual(0);
      await expect(cy - r - sw).toBeGreaterThanOrEqual(0);
      await expect(cx + r + sw).toBeLessThanOrEqual(W);
      await expect(cy + r + sw).toBeLessThanOrEqual(H);
    }
    // The top edge: padT is 10 and the 5% domain padding is about 7px; no room is kept for the 24px bubble.
    const top = Math.min(...circles.filter(c => c.r < 10).map(c => c.cy - c.r));
    await expect(top).toBeLessThan(16);
  },
};

/** Values 1000..1010 spread over the bins: with zero forced in, 11 of 12 bins were empty. The axes print counts and bin values. */
export const HistogramNarrowRange: Story = {
  render: () => <HistogramChart data={Array.from({length: 120}, (_, i) => 1000 + (i % 11))} title="Latency" />,
  play: async ({canvasElement}) => {
    await waitFor(() => expect(canvasElement.querySelectorAll('rect').length).toBeGreaterThan(0));
    const filled = attrs(canvasElement, 'rect', 'height').filter(h => h > 1);
    await expect(filled.length).toBeGreaterThanOrEqual(10);
    await expectAxisLabels(canvasElement, 4);
  },
};
/** Missing values are not counted and nothing reads NaN; no values at all is the shared empty state. */
export const HistogramMissingValues: Story = {
  render: () => <HistogramChart data={[3, 4, NaN, 5, null as unknown as number, 4]} bins={3} title="Scores" />,
  play: async ({canvasElement}) => {
    await expectFiniteChart(canvasElement);
    await expect(within(canvasElement).getByRole('img').getAttribute('aria-label')).toMatch(/^Scores\. 4 values from 3 to 5/);
  },
};
export const HistogramNoValues: Story = {
  render: () => <HistogramChart data={[]} title="Scores" />,
  play: async ({canvasElement}) => {
    await expectEmptyRoot(canvasElement, 'Scores');
  },
};
/** The box plot prints its value axis, and its axis starts near the data, not at zero. */
export const BoxPlotAxis: Story = {
  render: () => <BoxPlotChart groups={[{label: 'A', data: [1000, 1002, 1004, 1006, 1008]}, {label: 'B', data: [1001, 1003, 1005, 1009, 1010]}]} labels={['A', 'B']} title="Build time" />,
  play: async ({canvasElement}) => {
    await expectFiniteChart(canvasElement);
    await expectAxisLabels(canvasElement, 3);
    const boxes = attrs(canvasElement, 'rect', 'height');
    await expect(Math.max(...boxes)).toBeGreaterThan(20);
  },
};
