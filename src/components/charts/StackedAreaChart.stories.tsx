import {View} from '../../rn';
import {expect, waitFor, within} from 'storybook/test';
import {expectFiniteChart} from '../../testing/expectFiniteChart';
import {expectEmptyNested, expectEmptyRoot} from '../../testing/expectChartEmpty';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {StackedAreaChart, StreamGraph, StepLineChart, RangeAreaChart, CalendarHeatmap} from './StackedAreaChart';
import {stackedSeries, stackedLabels, rangeBand, months, calendarValues, manyPointsSeries, manyLabels} from './sampleData';
import U from './chartUtils';
import T from './chartText';

import {ThemeProvider} from '../../theme/ThemeProvider';

const meta = {
  title: 'Charts/StackedAreaChart',
  tags: ['autodocs'],
  component: StackedAreaChart,
  args: {series: stackedSeries, labels: stackedLabels, height: 180, normalise: false, curve: 'smooth', unit: 'k', title: 'Visits by channel'},
  argTypes: {
    normalise: {control: 'boolean'},
    curve: {control: 'select', options: ['linear', 'smooth']},
    height: {control: {type: 'number', min: 100, max: 480, step: 10}},
    unit: {control: 'text'},
    title: {control: 'text'},
  },
} satisfies Meta<typeof StackedAreaChart>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Normalised: Story = {args: {normalise: true}};
export const Linear: Story = {args: {curve: 'linear'}};
export const ManyPoints: Story = {args: {series: [...manyPointsSeries, {label: 'Mobile', data: manyPointsSeries[0].data.map(v => v * 0.6)}], labels: manyLabels}};
export const Empty: Story = {args: {series: [], labels: []}, play: async ({canvasElement}) => { await expectEmptyNested(canvasElement); }};

export const Stream: Story = {render: () => <StreamGraph series={stackedSeries} labels={stackedLabels} title="Stream graph" />};
export const StreamEmpty: Story = {
  render: () => <StreamGraph series={[]} labels={[]} title="Stream" />,
  play: async ({canvasElement}) => { await expectEmptyRoot(canvasElement, 'Stream'); },
};
export const StepLine: Story = {render: () => <StepLineChart series={stackedSeries} labels={stackedLabels} title="Step line" />};
/** `points` marks each sample: one dot per value per series. */
export const StepLineMiddle: Story = {
  render: () => <StepLineChart series={stackedSeries} labels={stackedLabels} align="middle" points />,
  play: async ({canvasElement}) => {
    const n = stackedSeries.reduce((sum, s) => sum + s.data.length, 0);
    await waitFor(() => expect(canvasElement.querySelectorAll('circle').length).toBe(n));
  },
};
export const StepLineEmpty: Story = {
  render: () => <StepLineChart series={[]} labels={[]} title="StepLine" />,
  play: async ({canvasElement}) => { await expectEmptyRoot(canvasElement, 'StepLine'); },
};
export const RangeArea: Story = {render: () => <RangeAreaChart band={rangeBand} labels={months.slice(0, 6)} title="Forecast with interval" />};
export const RangeAreaEmpty: Story = {
  render: () => <RangeAreaChart labels={[]} title="RangeArea" />,
  play: async ({canvasElement}) => { await expectEmptyRoot(canvasElement, 'RangeArea'); },
};
export const Calendar: Story = {render: () => <CalendarHeatmap values={calendarValues} weeks={26} title="Contributions" />};
export const CalendarMondayStart: Story = {render: () => <CalendarHeatmap values={calendarValues} weeks={20} cell={16} startWeekday={1} accent="tertiary" />};
export const CalendarEmpty: Story = {
  render: () => <CalendarHeatmap values={[]} title="Calendar" />,
  play: async ({canvasElement}) => { await expectEmptyRoot(canvasElement, 'Calendar'); },
};

/** Narrow container (240px): labels thin or wrap and nothing runs outside the box. */
export const Narrow: Story = {
  render: (args) => <View style={{width: 240}}><StackedAreaChart {...args} /></View>,
};

/** A `null` in the mid line is a gap: the line breaks there instead of dropping to zero. */
export const RangeAreaNullMidSample: Story = {
  tags: ['!autodocs'],
  render: () => <RangeAreaChart band={{low: [1000, 1002, 1001, 1004, 1003], high: [1008, 1010, 1009, 1012, 1011], mid: [1004, 1006, null as unknown as number, 1008, 1007]}} labels={['a', 'b', 'c', 'd', 'e']} title="Gap in the mid line" />,
  play: async ({canvasElement}) => {
    const mid = () => canvasElement.querySelector('path[stroke-width="2"][fill="none"]')?.getAttribute('d') ?? '';
    await waitFor(async () => { await expect(mid()).not.toBe(''); });
    await expect(mid().replace(/[^MLC]/g, '')).toBe('MLML');
  },
};

/** Path start commands per drawn line: a gap is a second `M`, a line that vanished has none. */
const moves = (el: HTMLElement) => [...el.querySelectorAll('path[fill="none"]')].map(p => (p.getAttribute('d')?.match(/M/g) || []).length);

/**
 * Missing values (null, NaN) are gaps, as in LineChart: null was read as 0, so the step dropped below an axis
 * that excludes 0, and NaN printed into the path.
 */
export const StepLineMissingValues: Story = {
  render: () => <StepLineChart series={[{label: 'Sensor', data: [12, 14, null as unknown as number, 15, NaN, 13, 16]}]}
    labels={['1', '2', '3', '4', '5', '6', '7']} points title="Readings" />,
  play: async ({canvasElement}) => {
    await expectFiniteChart(canvasElement);
    await expect(moves(canvasElement)).toEqual([3]);
    await expect(canvasElement.querySelectorAll('circle')).toHaveLength(5);
    const h = Number(canvasElement.querySelector('svg')?.getAttribute('height'));
    const ys = [...canvasElement.querySelectorAll('circle')].map(c => Number(c.getAttribute('cy')));
    for (const y of ys) await expect(y).toBeLessThanOrEqual(h);
  },
};

/** Label i sits under sample i, also when fewer labels than samples are given. */
export const StepLineLabelsUnderPoints: Story = {
  render: () => <View style={{width: 360}}><StepLineChart series={[{label: 'Load', data: [3, 5, 4, 6, 7, 5, 8, 9]}]} labels={['A', 'B', 'C', 'D']} points title="Load" /></View>,
  play: async ({canvasElement}) => {
    await waitFor(() => expect(canvasElement.querySelectorAll('circle').length).toBe(8));
    const svgLeft = canvasElement.querySelector('svg')!.getBoundingClientRect().left;
    const cxs = [...canvasElement.querySelectorAll('circle')].map(c => Number(c.getAttribute('cx')));
    for (const [i, l] of ['A', 'B', 'C', 'D'].entries()) {
      const r = within(canvasElement).getByText(l).getBoundingClientRect();
      await expect(Math.abs(r.left + r.width / 2 - (svgLeft + cxs[i]!))).toBeLessThan(2);
    }
  },
};

/** Label i sits under sample i of the band, also when fewer labels than samples are given. */
export const RangeAreaLabelsUnderPoints: Story = {
  render: () => <View style={{width: 360}}><RangeAreaChart band={rangeBand} labels={['Jan', 'Feb', 'Mar']} title="Forecast" /></View>,
  play: async ({canvasElement}) => {
    await waitFor(() => expect(canvasElement.querySelector('svg')).not.toBeNull());
    const svg = canvasElement.querySelector('svg')!;
    const w = Number(svg.getAttribute('width'));
    const n = rangeBand.high.length, padL = 38, padR = 8;
    for (const [i, l] of ['Jan', 'Feb', 'Mar'].entries()) {
      const x = padL + ((w - padL - padR) * i) / (n - 1);
      const r = within(canvasElement).getByText(l).getBoundingClientRect();
      await expect(Math.abs(r.left + r.width / 2 - (svg.getBoundingClientRect().left + x))).toBeLessThan(2);
    }
  },
};

/** The band fills the plot: zero was forced into the y domain, so a band around 1000 was a sliver at the top. */
export const RangeAreaNarrowRange: Story = {
  render: () => <RangeAreaChart band={{low: [1000, 1002, 1001, 1004], high: [1008, 1010, 1009, 1012], mid: [1004, 1006, 1005, 1008]}} labels={['Q1', 'Q2', 'Q3', 'Q4']} title="Narrow band" />,
  play: async ({canvasElement}) => {
    await waitFor(() => expect(canvasElement.querySelector('svg path')).toBeTruthy());
    const svg = canvasElement.querySelector('svg')!.getBoundingClientRect();
    const band = canvasElement.querySelector('svg path')!.getBoundingClientRect();
    await expect(band.height).toBeGreaterThan(svg.height * 0.5);
  },
};
/** A series longer than the first is drawn inside the plot: the x scale was sized from series[0] alone. */
export const StepLineUnevenSeries: Story = {
  render: () => <StepLineChart points series={[{label: 'Short', data: [3, 5, 4]}, {label: 'Long', data: [2, 4, 6, 5, 7, 6]}]} title="Uneven series" />,
  play: async ({canvasElement}) => {
    await waitFor(() => expect(canvasElement.querySelectorAll('svg circle').length).toBe(9));
    const svg = canvasElement.querySelector('svg')!.getBoundingClientRect();
    for (const c of canvasElement.querySelectorAll('svg circle')) {
      const r = c.getBoundingClientRect();
      await expect(r.right).toBeLessThanOrEqual(svg.right + 0.5);
    }
  },
};

/** Labels past the last sample are dropped: they had no point to sit under and piled up at the right edge. */
export const LabelsBeyondSamples: Story = {
  render: () => (
    <View style={{width: 360, gap: 16}}>
      <StackedAreaChart series={[{label: 'Visits', data: [3, 5, 4]}]} labels={['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun']} title="Stacked" />
      <StreamGraph series={[{label: 'Visits', data: [3, 5, 4]}]} labels={['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun']} title="Stream" />
      <StepLineChart series={[{label: 'Load', data: [3, 5, 4]}]} labels={['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun']} title="Step" />
      <RangeAreaChart band={{low: [1, 2, 3], high: [4, 5, 6]}} labels={['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun']} title="Range" />
    </View>
  ),
  play: async ({canvasElement}) => {
    const c = within(canvasElement);
    await waitFor(() => expect(c.getAllByText('Mar')).toHaveLength(4));
    for (const l of ['Apr', 'May', 'Jun']) await expect(c.queryAllByText(l)).toHaveLength(0);
  },
};

/** A range band sits on a non-zero baseline, so its gridlines carry their values in the left gutter. */
export const RangeAreaYLabels: Story = {
  render: () => <View style={{width: 360}}><RangeAreaChart band={{low: [1000, 1002, 1001, 1004], high: [1008, 1010, 1009, 1012]}} labels={['Q1', 'Q2', 'Q3', 'Q4']} title="Narrow band" /></View>,
  play: async ({canvasElement}) => {
    await waitFor(() => expect(canvasElement.querySelectorAll('svg line').length).toBeGreaterThan(1));
    const lines = canvasElement.querySelectorAll('svg line').length;
    // The labels are the axis' own formatted ticks, one per gridline; checked by text, not by pixel.
    const [lo, hi] = U.paddedDomain([1000, 1002, 1001, 1004, 1008, 1010, 1009, 1012]);
    const labels = T.formatTicks(U.ticks(lo, hi, 4));
    await expect(labels).toHaveLength(lines);
    for (const l of labels) await expect(within(canvasElement).getByText(l)).toBeVisible();
  },
};

/** One sample has one label: the sample count had a floor of 2, so a second label sat at the right edge with no point. */
export const RangeAreaOneSample: Story = {
  render: () => <View style={{width: 360}}><RangeAreaChart band={{low: [1], high: [2], mid: [1.5]}} labels={['Jan', 'Feb']} title="One sample" /></View>,
  play: async ({canvasElement}) => {
    const c = within(canvasElement);
    await waitFor(() => expect(c.getByText('Jan')).toBeVisible());
    await expect(c.queryByText('Feb')).toBeNull();
    await expectFiniteChart(canvasElement);
  },
};

/** A larger `labelSmall` widens the y-axis gutter, so no tick is cut. */
export const LargerLabelSmall: Story = {
  decorators: [(Frame) => <ThemeProvider typescale={{labelSmall: {fontSize: 22, lineHeight: 28}}}><View style={{width: 360}}><Frame /></View></ThemeProvider>],
  play: async ({canvas}) => {
    const ticks = await waitFor(async () => {
      const found = canvas.getAllByText(/^[0-9.]+k$/);
      await expect(found.length).toBeGreaterThan(1);
      return found;
    });
    await waitFor(async () => { for (const t of ticks) await expect(t.scrollWidth, `"${t.textContent}" is cut`).toBeLessThanOrEqual(t.clientWidth); });
  },
};

/** With the shipped type the gutter stays 38dp; "100%" takes at most a dp or two more, and is not cut. */
export const DefaultGutter: Story = {
  play: async ({canvasElement}) => {
    await waitFor(() => expect(canvasElement.querySelector('line')).toHaveAttribute('x1', '38'));
  },
};
export const NormalisedGutter: Story = {
  args: {normalise: true},
  play: async ({canvas, canvasElement}) => {
    const full = await waitFor(() => canvas.getByText('100%'));
    await expect(full.scrollWidth).toBeLessThanOrEqual(full.clientWidth);
    await expect(Number(canvasElement.querySelector('line')!.getAttribute('x1'))).toBeLessThanOrEqual(40);
  },
};
