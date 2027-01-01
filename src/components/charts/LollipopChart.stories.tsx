import {expect, waitFor, within} from 'storybook/test';
import {contrastRatio} from './chartText';
import {expectEmptyRoot} from '../../testing/expectChartEmpty';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {LollipopChart, DumbbellChart, SlopeChart, BumpChart, ParetoChart, PopulationPyramidChart, TornadoChart} from './LollipopChart';
import {rankRows, longRankRows, manyRankRows, lollipopChangeRows, slopeSeries, paretoRows, pyramidRows, accentControl} from './sampleData';

import {ThemeProvider} from '../../theme/ThemeProvider';
import {View} from '../../rn';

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

/** The drawn chart's height, read from its accessible image. */
const chartHeight = (el: HTMLElement) => within(el).getAllByRole('img')[0].getBoundingClientRect().height;

/** `height` sizes the chart: the rows share it instead of keeping their fixed 26dp. */
export const FixedHeight: Story = {
  args: {height: 400},
  play: async ({canvasElement}) => {
    await expect(Math.abs(chartHeight(canvasElement) - 400)).toBeLessThanOrEqual(8);
  },
};
/** No data: a message instead of an empty box that looks like a failed render. */
export const Empty: Story = {
  args: {rows: []},
  play: async ({canvasElement, args}) => {
    await expectEmptyRoot(canvasElement, args.title);
    await expect(within(canvasElement).getByText('No data to show')).toBeVisible();
  },
};

export const Dumbbell: Story = {render: () => <DumbbellChart rows={lollipopChangeRows} fromLabel="Q1" toLabel="Q2" improveWhen="up" title="Rating change" />};
/** `height` sizes the dumbbell too, legend included. */
export const DumbbellFixedHeight: Story = {
  render: () => <DumbbellChart rows={lollipopChangeRows} fromLabel="Q1" toLabel="Q2" height={400} title="Rating change" />,
  play: async ({canvasElement}) => {
    await expect(Math.abs(chartHeight(canvasElement) - 400)).toBeLessThanOrEqual(8);
  },
};
export const DumbbellEmpty: Story = {
  render: () => <DumbbellChart rows={[]} title="Dumbbell" />,
  play: async ({canvasElement}) => { await expectEmptyRoot(canvasElement, 'Dumbbell'); },
};
export const Slope: Story = {render: () => <SlopeChart series={slopeSeries} stops={['2022', '2023', '2024', '2025']} title="Score by year" />};

/** The first opaque background behind `el`, as a CSS colour (the page is white when none is set). */
const bgBehind = (el: Element): string => {
  for (let n: Element | null = el; n; n = n.parentElement) {
    const c = getComputedStyle(n).backgroundColor;
    if (c && c !== 'transparent' && !/rgba\(.*,\s*0\)$/.test(c)) return c;
  }
  return 'rgb(255, 255, 255)';
};
const overlaps = (a: DOMRect, b: DOMRect) => a.left < b.right - 0.5 && b.left < a.right - 0.5 && a.top < b.bottom - 0.5 && b.top < a.bottom - 0.5;
const CLOSE_SERIES = [
  {label: 'North', data: [50, 70]}, {label: 'South', data: [51, 40]}, {label: 'East', data: [52, 71]},
  {label: 'West', data: [20, 30]}, {label: 'Central', data: [21, 31]}, {label: 'Coast', data: [80, 60]},
];
/**
 * End labels stay legible and apart: the start names were painted in their series colour, below 4.5:1 for some
 * roles, and series that start or end close together printed on top of each other.
 */
export const SlopeLabelsReadable: Story = {
  render: () => <SlopeChart series={CLOSE_SERIES} stops={['2024', '2025']} title="Share by region" />,
  play: async ({canvasElement}) => {
    const c = within(canvasElement);
    const names = CLOSE_SERIES.map(s => c.getByText(s.label));
    const values = CLOSE_SERIES.map(s => c.getByText(String(s.data[1])));
    for (const group of [names, values]) {
      for (const el of group) {
        await expect(contrastRatio(getComputedStyle(el).color, bgBehind(el))).toBeGreaterThanOrEqual(4.5);
      }
      const rects = group.map(el => el.getBoundingClientRect());
      for (let a = 0; a < rects.length; a++) for (let b = a + 1; b < rects.length; b++) {
        await expect(overlaps(rects[a]!, rects[b]!)).toBe(false);
      }
    }
  },
};
/** A long value prints on one line next to its row: the fixed 40dp value box wrapped "1234.5%" onto two. */
export const LongValues: Story = {
  args: {rows: [{label: 'North', value: 123456.5}, {label: 'South', value: 98000.25}, {label: 'East', value: 7.5}], unit: '%'},
  play: async ({canvasElement}) => {
    for (const text of ['123456.5%', '98000.25%', '7.5%']) {
      const el = within(canvasElement).getByText(text);
      await expect(el.scrollWidth).toBeLessThanOrEqual(el.clientWidth);
      await expect(el.getBoundingClientRect().height).toBeLessThanOrEqual(20);
    }
  },
};
export const SlopeEmpty: Story = {
  render: () => <SlopeChart series={[]} stops={[]} title="Slope" />,
  play: async ({canvasElement}) => { await expectEmptyRoot(canvasElement, 'Slope'); },
};
export const Bump: Story = {render: () => <BumpChart series={slopeSeries} stops={['2022', '2023', '2024', '2025']} title="Rank by year" />};
export const Pareto: Story = {render: () => <ParetoChart rows={paretoRows} threshold={80} title="Bug reports by cause" />};
/**
 * The gutters carry numbers: counts on the left, the cumulative percentage on the right, the categories under
 * the bars and the threshold named on its line. They were reserved and left empty.
 */
export const ParetoAxes: Story = {
  render: () => <ParetoChart rows={paretoRows} threshold={80} title="Bug reports by cause" />,
  play: async ({canvasElement}) => {
    const c = within(canvasElement);
    for (const text of ['150', '100', '0', '100%', '50%', 'Crash', 'Typos', '80%']) {
      const els = await c.findAllByText(text);
      for (const el of els) await expect(el.scrollWidth).toBeLessThanOrEqual(el.clientWidth);
    }
  },
};
export const ParetoEmpty: Story = {
  render: () => <ParetoChart rows={[]} title="Pareto" />,
  play: async ({canvasElement}) => { await expectEmptyRoot(canvasElement, 'Pareto'); },
};
export const PopulationPyramid: Story = {render: () => <PopulationPyramidChart rows={pyramidRows} leftLabel="Women" rightLabel="Men" unit="%" title="Age distribution" />};
/** `height` sizes the pyramid, header row included. */
export const PyramidFixedHeight: Story = {
  render: () => <PopulationPyramidChart rows={pyramidRows} leftLabel="Women" rightLabel="Men" unit="%" height={400} title="Age distribution" />,
  play: async ({canvasElement}) => {
    await expect(Math.abs(chartHeight(canvasElement) - 400)).toBeLessThanOrEqual(8);
  },
};
export const PyramidEmpty: Story = {
  render: () => <PopulationPyramidChart rows={[]} title="Pyramid" />,
  play: async ({canvasElement}) => { await expectEmptyRoot(canvasElement, 'Pyramid'); },
};
export const Tornado: Story = {render: () => <TornadoChart rows={[{label: 'Price', left: 12, right: 18}, {label: 'Volume', left: 9, right: 14}, {label: 'Churn', left: 16, right: 6}]} leftLabel="Downside" rightLabel="Upside" title="Sensitivity" />};

/** The value column is measured with the `labelMedium` it is drawn in, so a larger one cuts no value. */
export const LargerLabelMedium: Story = {
  args: {rows: [{label: 'North', value: 1234.5}, {label: 'South', value: 80}], unit: '%'},
  decorators: [(Frame) => <ThemeProvider typescale={{labelMedium: {fontSize: 22, lineHeight: 28}}}><View style={{width: 360}}><Frame /></View></ThemeProvider>],
  play: async ({canvas}) => {
    const value = await canvas.findByText('1234.5%');
    await waitFor(() => expect(value.scrollWidth, 'value is cut').toBeLessThanOrEqual(value.clientWidth));
  },
};
