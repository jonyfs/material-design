import {expect, waitFor, within} from 'storybook/test';
import {expectEmptyRoot} from '../../testing/expectChartEmpty';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {CandlestickChart, BulletChart, GanttChart} from './CandlestickChart';
import {candles, manyCandles, bulletRows, ganttTasks} from './sampleData';

const meta = {
  title: 'Charts/CandlestickChart',
  tags: ['autodocs'],
  component: CandlestickChart,
  args: {candles, height: 200, title: 'Weekly price action'},
  argTypes: {
    height: {control: {type: 'number', min: 100, max: 480, step: 10}},
    title: {control: 'text'},
  },
} satisfies Meta<typeof CandlestickChart>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const ManyPoints: Story = {args: {candles: manyCandles, title: '60 sessions'}};
/** No data: a message instead of an empty box that looks like a failed render. */
export const Empty: Story = {
  args: {candles: []},
  play: async ({canvasElement, args}) => {
    await expectEmptyRoot(canvasElement, args.title);
    await expect(within(canvasElement).getByText('No data to show')).toBeVisible();
  },
};

export const Bullet: Story = {render: () => <BulletChart rows={bulletRows} title="Targets vs actuals" />};
export const BulletAccent: Story = {render: () => <BulletChart rows={bulletRows} accent="tertiary" max={1600} title="Shared scale" />};
export const BulletEmpty: Story = {
  render: () => <BulletChart rows={[]} title="Bullet" />,
  play: async ({canvasElement}) => { await expectEmptyRoot(canvasElement, 'Bullet'); },
};
export const Gantt: Story = {render: () => <GanttChart tasks={ganttTasks} title="Project plan" />};

/** The drawn chart's height, read from its accessible image. */
const chartHeight = (el: HTMLElement) => within(el).getAllByRole('img')[0].getBoundingClientRect().height;

/** `height` sizes the Gantt chart: the rows share it instead of keeping their fixed 26dp. */
export const GanttFixedHeight: Story = {
  render: () => <GanttChart tasks={ganttTasks} height={300} title="Project plan" />,
  play: async ({canvasElement}) => {
    await expect(Math.abs(chartHeight(canvasElement) - 300)).toBeLessThanOrEqual(8);
  },
};

const DAY = 86400000, T0 = Date.UTC(2026, 0, 5);
/**
 * Epoch-millisecond spans: the axis starts at the earliest task, not at zero. Anchored at zero, a ten-day task
 * in 2026 is 0.00002% of the axis and every bar collapsed to a 3dp sliver at the right edge.
 */
export const GanttEpochMs: Story = {
  render: () => <GanttChart title="Sprint plan" tasks={[
    {label: 'Plan', start: T0, end: T0 + 3 * DAY}, {label: 'Build', start: T0 + 3 * DAY, end: T0 + 10 * DAY},
    {label: 'Ship', start: T0 + 10 * DAY, end: T0 + 12 * DAY}]} />,
  play: async ({canvasElement}) => {
    await waitFor(() => expect(canvasElement.querySelectorAll('svg').length).toBe(3));
    const bars = [...canvasElement.querySelectorAll('svg')].map(svg => svg.querySelectorAll('rect')[1]);
    const widths = bars.map(r => Number(r.getAttribute('width')));
    await expect(Math.max(...widths)).toBeGreaterThan(50);
    await expect(Number(bars[0].getAttribute('x'))).toBeLessThan(1);
  },
};

/** Prices are not proportions: the summary reports the real low, not a zero the data never touched. */
export const PriceRange: Story = {
  args: {candles: [{o: 1002, h: 1008, l: 1000, c: 1005}, {o: 1005, h: 1010, l: 1003, c: 1004}], title: 'Narrow range'},
  play: async ({canvasElement}) => {
    await expect(within(canvasElement).getByRole('img').getAttribute('aria-label')).toContain('low 1000, high 1010');
    // The reserved gutter carries the price scale, and each tick reads differently (they all read "1k" before).
    await expect(await within(canvasElement).findByText('1005')).toBeVisible();
    await expect(within(canvasElement).getByText('1007.5')).toBeVisible();
  },
};
export const GanttEmpty: Story = {
  render: () => <GanttChart tasks={[]} title="Gantt" />,
  play: async ({canvasElement}) => { await expectEmptyRoot(canvasElement, 'Gantt'); },
};

/** With no data the chart still answers to the name the caller gave it. */
export const EmptyKeepsAccessibilityLabel: Story = {
  tags: ['!autodocs'],
  args: {candles: [], accessibilityLabel: 'ACME share price'},
  play: async ({canvas}) => { await expect(canvas.getByRole('img', {name: 'ACME share price'})).toBeVisible(); },
};
