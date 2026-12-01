import {expect, spyOn, within} from 'storybook/test';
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
export const HistogramEmpty: Story = {render: () => <HistogramChart data={[]} />};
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
