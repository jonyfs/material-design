import {expect, waitFor, within} from 'storybook/test';
import {View} from '../../rn';
import {expectEmptyNested} from '../../testing/expectChartEmpty';
import {expectFiniteChart} from '../../testing/expectFiniteChart';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {LineChart, AreaChart, Sparkline} from './LineChart';
import {ThemeProvider} from '../../theme/ThemeProvider';
import {revenueSeries, months, manyPointsSeries, manyLabels, sparkData} from './sampleData';

const meta = {
  title: 'Charts/LineChart',
  tags: ['autodocs'],
  component: LineChart,
  args: {
    series: revenueSeries, labels: months, height: 180, area: false, curve: 'linear', points: false,
    grid: true, axis: true, baseline: 'zero', distinguishBy: 'color+dash', unit: 'k', title: 'Monthly revenue',
  },
  argTypes: {
    curve: {control: 'select', options: ['linear', 'smooth']},
    baseline: {control: 'select', options: ['zero', 'auto']},
    distinguishBy: {control: 'select', options: ['color', 'color+dash']},
    area: {control: 'boolean'},
    points: {control: 'boolean'},
    grid: {control: 'boolean'},
    axis: {control: 'boolean'},
    height: {control: {type: 'number', min: 80, max: 480, step: 10}},
    unit: {control: 'text'},
    title: {control: 'text'},
  },
} satisfies Meta<typeof LineChart>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Smooth: Story = {args: {curve: 'smooth', points: true}};
export const AutoBaseline: Story = {args: {baseline: 'auto'}};
export const ColorOnly: Story = {args: {distinguishBy: 'color'}};
export const ManyPoints: Story = {args: {series: manyPointsSeries, labels: manyLabels, title: 'Daily active users'}};
export const LongLabels: Story = {args: {labels: months.map(m => `${m} fiscal period`)}};
/**
 * A narrow range away from zero: the y labels need a decimal ("1002.5"), and the gutter is sized for the labels
 * it prints. It was sized for "1k", so every label was clipped to "10…".
 */
export const NarrowRangeAxis: Story = {
  args: {series: [{label: 'Index', data: [1000, 1004, 1003, 1008, 1010]}], labels: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'], baseline: 'auto', unit: '', title: 'Index level'},
  play: async ({canvasElement}) => {
    const label = await within(canvasElement).findByText('1002.5');
    await expect(label.scrollWidth).toBeLessThanOrEqual(label.clientWidth);
  },
};
/** A unit of wide glyphs ("MW") fits the y gutter, which was sized from an average glyph width. */
export const WideUnitAxis: Story = {
  args: {series: [{label: 'Load', data: [400, 650, 800, 720, 1000]}], labels: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'], baseline: 'zero', unit: 'MW', title: 'Grid load'},
  play: async ({canvasElement}) => {
    for (const text of ['1kMW', '500MW', '0MW']) {
      const el = await within(canvasElement).findByText(text);
      await expect(el.scrollWidth).toBeLessThanOrEqual(el.clientWidth);
    }
  },
};
/** Path start commands per drawn line: a gap is a second `M`, a line that vanished has none. */
const moves = (el: HTMLElement) => [...el.querySelectorAll('path[fill="none"]')].map(p => (p.getAttribute('d')?.match(/M/g) || []).length);

/**
 * Missing values (null, NaN) are gaps. They printed "NaN" into the path, which the renderer drops, so the
 * whole series vanished; null was read as zero by the scale and dipped the line to the axis.
 */
export const MissingValues: Story = {
  args: {series: [{label: 'Sensor', data: [12, 14, null, 15, NaN, 13, 16]}], labels: ['1', '2', '3', '4', '5', '6', '7'],
    baseline: 'auto', points: true, unit: '', title: 'Readings'},
  play: async ({canvasElement}) => {
    await expectFiniteChart(canvasElement);
    await expect(moves(canvasElement)).toEqual([3]);
    await expect(canvasElement.querySelectorAll('circle')).toHaveLength(5);
    await expect(within(canvasElement).getByRole('img').getAttribute('aria-label')).toBe('Readings. Sensor: up from 12 to 16, low 12, high 16.');
  },
};
/** The same gaps on a smooth, filled area: each run is closed to the baseline on its own. */
export const MissingValuesArea: Story = {
  args: {...MissingValues.args, area: true, curve: 'smooth', baseline: 'zero'},
  play: async ({canvasElement}) => {
    await expectFiniteChart(canvasElement);
    const area = canvasElement.querySelector('path[fill-opacity="0.16"]');
    await expect((area?.getAttribute('d')?.match(/Z/g) || []).length).toBe(3);
  },
};
/** A second series longer than the first stays inside the plot: the x scale spans the longest one. */
export const UnequalLengths: Story = {
  args: {series: [{label: 'Plan', data: [10, 12, 14]}, {label: 'Actual', data: [9, 11, 15, 16, 18, 21]}], labels: [], points: true, unit: '', title: 'Plan vs actual'},
  render: (args) => <View style={{width: 320}}><LineChart {...args} /></View>,
  play: async ({canvasElement}) => {
    await waitFor(() => expect(canvasElement.querySelectorAll('circle')).toHaveLength(9)); // the legend draws before the plot
    await expectFiniteChart(canvasElement);
    const svgW = Number(canvasElement.querySelector('svg')?.getAttribute('width'));
    const xs = [...canvasElement.querySelectorAll('circle')].map(c => Number(c.getAttribute('cx')));
    await expect(Math.max(...xs)).toBeLessThanOrEqual(svgW);
  },
};
export const Empty: Story = {args: {series: [], labels: []}, play: async ({canvasElement}) => { await expectEmptyNested(canvasElement); }};

export const Area: Story = {render: () => <AreaChart series={revenueSeries} labels={months} curve="smooth" title="Monthly revenue" />};
export const AreaEmpty: Story = {
  render: () => <AreaChart series={[]} labels={[]} title="Area" />,
  play: async ({canvasElement}) => { await expectEmptyNested(canvasElement); },
};
export const SparklineDefault: Story = {render: () => <Sparkline data={sparkData} />};
export const SparklineLine: Story = {render: () => <Sparkline data={sparkData} area={false} width={160} height={48} accent="tertiary" />};
export const SparklineError: Story = {render: () => <Sparkline data={[14, 12, 13, 9, 8, 6, 7, 4]} accent="error" />};
export const SparklineEmpty: Story = {render: () => <Sparkline data={[]} />};
/** A missing last value: the line breaks and the end dot sits on the latest real value. */
export const SparklineMissing: Story = {
  render: () => <Sparkline data={[4, 6, null, 7, 9, NaN]} />,
  play: async ({canvasElement}) => {
    await expectFiniteChart(canvasElement);
    await expect(canvasElement.querySelector('circle')?.getAttribute('cx')).not.toBeNull();
  },
};
/** A rise then a plateau: the smooth curve stays inside the box instead of bulging past the top and clipping. */
export const SparklinePlateau: Story = {
  render: () => <Sparkline data={[0, 10, 10, 10, 0]} area={false} height={32} />,
  play: async ({canvasElement}) => {
    const d = canvasElement.querySelector('path')?.getAttribute('d') ?? '';
    const ys = [...d.matchAll(/(-?\d+\.\d+) (-?\d+\.\d+)/g)].map(m => Number(m[2]));
    await expect(Math.min(...ys)).toBeGreaterThanOrEqual(0);
    await expect(Math.max(...ys)).toBeLessThanOrEqual(32);
  },
};

/** Locks the narrow case: labels thin out and the y gutter holds, instead of every label wrapping or overlapping. */
export const Narrow: Story = {
  render: (args) => <View style={{width: 240}}><LineChart {...args} /></View>,
};
/** Large values print compactly (1.2k, not 1200) so the gutter stays small. */
export const LargeValues: Story = {args: {series: revenueSeries.map(s => ({...s, data: s.data.map(v => v * 1000)})), labels: months, unit: ''}};
/** Right-to-left: the plot keeps its data order while the surrounding layout mirrors. */
export const RightToLeft: Story = {
  render: (args) => <View style={{direction: 'rtl'}}><LineChart {...args} /></View>,
};

/** The shipped lowercase theme: the first and last slots of a narrow line chart overlap, the labels must not. */
export const LongLabelsCollide: Story = {
  tags: ['!autodocs'],
  args: {labels: ['Northern region', 'Southern region'], series: [{label: 'Revenue', data: [42, 61]}]},
  render: (args) => <View style={{width: 230}}><LineChart {...args} /></View>,
  play: async ({canvas}) => {
    await waitFor(async () => {
      const [north, south] = [canvas.getByText('Northern region'), canvas.getByText('Southern region')].map((l) => l.getBoundingClientRect());
      await expect(north!.right).toBeLessThanOrEqual(south!.left - 3.5);
    });
  },
};

/** A tall label line: the y labels stay inside the chart and clear of the category row (PR #473 N3). */
export const TallLabelLine: Story = {
  tags: ['!autodocs'],
  args: {labels: ['Q1', 'Q2'], series: [{label: 'Revenue', data: [0, 100]}], unit: 'k'},
  decorators: [(Frame) => <ThemeProvider typescale={{labelSmall: {lineHeight: 32}}}><View style={{width: 360}}><Frame /></View></ThemeProvider>],
  play: async ({canvas, canvasElement}) => {
    await waitFor(async () => {
      const chart = canvasElement.querySelector('[role="img"]')!.getBoundingClientRect();
      const q1 = canvas.getByText('Q1').getBoundingClientRect();
      const ys = canvas.getAllByText(/k$/).map((l) => l.getBoundingClientRect());
      await expect(ys.length).toBeGreaterThan(1);
      for (const y of ys) {
        await expect(y.top).toBeGreaterThanOrEqual(chart.top - 0.5);
        await expect(y.bottom).toBeLessThanOrEqual(q1.top + 0.5);
      }
    });
  },
};
