import {View} from '../../rn';
import {expect, waitFor, within} from 'storybook/test';
import {expectFiniteChart} from '../../testing/expectFiniteChart';
import {expectEmptyNested, expectEmptyRoot} from '../../testing/expectChartEmpty';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {ComboChart, DotPlotChart, RangeBarChart, StepAreaChart, NormalizedBarChart} from './ComboChart';
import {comboBars, comboLine, comboLabels, dotRows, rangeRows, revenueSeries, months, quarterSeries, quarters} from './sampleData';

const meta = {
  title: 'Charts/ComboChart',
  tags: ['autodocs'],
  component: ComboChart,
  args: {labels: comboLabels, bars: comboBars, line: comboLine, height: 180, lineUnit: '%', barUnit: '', title: 'Orders and conversion'},
  argTypes: {
    height: {control: {type: 'number', min: 100, max: 480, step: 10}},
    lineUnit: {control: 'text'},
    barUnit: {control: 'text'},
    title: {control: 'text'},
  },
} satisfies Meta<typeof ComboChart>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const BarsOnly: Story = {args: {line: undefined}};
export const Empty: Story = {args: {labels: [], bars: undefined, line: undefined}, play: async ({canvasElement}) => { await expectEmptyNested(canvasElement); }};

export const DotPlot: Story = {render: () => <DotPlotChart rows={dotRows} seriesLabels={['2024', '2025']} unit="%" title="Satisfaction by team" />};
export const DotPlotEmpty: Story = {
  render: () => <DotPlotChart rows={[]} title="DotPlot" />,
  play: async ({canvasElement}) => { await expectEmptyRoot(canvasElement, 'DotPlot'); },
};
export const RangeBar: Story = {render: () => <RangeBarChart rows={rangeRows} unit="°C" title="Daily temperature range" />};
export const RangeBarEmpty: Story = {
  render: () => <RangeBarChart rows={[]} title="RangeBar" />,
  play: async ({canvasElement}) => { await expectEmptyRoot(canvasElement, 'RangeBar'); },
};

/** The drawn chart's height, read from its accessible image. */
const chartHeight = (el: HTMLElement) => within(el).getAllByRole('img')[0].getBoundingClientRect().height;

/** `height` sizes the dot plot, legend included: the rows share it instead of keeping their fixed 26dp. */
export const DotPlotFixedHeight: Story = {
  render: () => <DotPlotChart rows={dotRows} seriesLabels={['2024', '2025']} unit="%" height={360} title="Satisfaction by team" />,
  play: async ({canvasElement}) => {
    await expect(Math.abs(chartHeight(canvasElement) - 360)).toBeLessThanOrEqual(8);
  },
};
/** `height` sizes the range bars: the rows share it instead of keeping their fixed 26dp. */
export const RangeBarFixedHeight: Story = {
  render: () => <RangeBarChart rows={rangeRows} unit="°C" height={360} title="Daily temperature range" />,
  play: async ({canvasElement}) => {
    await expect(Math.abs(chartHeight(canvasElement) - 360)).toBeLessThanOrEqual(8);
  },
};
export const StepArea: Story = {render: () => <StepAreaChart series={revenueSeries} labels={months} title="Plan changes" />};
export const StepAreaEmpty: Story = {
  render: () => <StepAreaChart series={[]} labels={[]} title="StepArea" />,
  play: async ({canvasElement}) => { await expectEmptyRoot(canvasElement, 'StepArea'); },
};
export const NormalizedBar: Story = {render: () => <NormalizedBarChart series={quarterSeries} labels={quarters} title="Mix by quarter" />};
export const NormalizedBarHorizontal: Story = {render: () => <NormalizedBarChart series={quarterSeries} labels={quarters} orientation="horizontal" />};
export const NormalizedBarEmpty: Story = {
  render: () => <NormalizedBarChart series={[]} labels={[]} title="NormalizedBar" />,
  play: async ({canvasElement}) => { await expectEmptyRoot(canvasElement, 'NormalizedBar'); },
};

/** Narrow container (240px): labels thin or wrap and nothing runs outside the box. */
export const Narrow: Story = {
  render: (args) => <View style={{width: 240}}><ComboChart {...args} /></View>,
};

/** A missing sample is a gap: it draws no bar or point and does not break either axis. */
export const MissingSamples: Story = {
  tags: ['!autodocs'],
  args: {labels: ['a', 'b', 'c'], bars: {label: 'Orders', data: [10, NaN, 30]}, line: {label: 'Rate', data: [2, undefined as unknown as number, 6]}},
  play: async ({canvasElement}) => {
    // The legend has an SVG of its own from the first frame, so wait for the plot's points.
    await waitFor(async () => { await expect(canvasElement.querySelectorAll('circle')).toHaveLength(2); });
    await expectFiniteChart(canvasElement);
  },
};

/** A `null` line sample is a gap too: the line breaks there instead of dropping to zero. */
export const NullLineSample: Story = {
  tags: ['!autodocs'],
  args: {labels: ['a', 'b', 'c', 'd', 'e'], bars: {label: 'Orders', data: [10, 20, 30, 40, 50]}, line: {label: 'Rate', data: [2, 4, null as unknown as number, 6, 8]}},
  play: async ({canvasElement}) => {
    await waitFor(async () => { await expect(canvasElement.querySelectorAll('circle')).toHaveLength(4); });
    // Two runs of two points: the path moves (M) twice and never visits the missing slot.
    const d = canvasElement.querySelector('path[stroke-width="2.5"]')?.getAttribute('d') ?? '';
    await expect(d.replace(/[^ML]/g, '')).toBe('MLML');
  },
};

/** Each right-axis label is centred on a gridline, as the left ones are (PR #28 N5). */
export const RightLabelsOnGridlines: Story = {
  tags: ['!autodocs'],
  args: {labels: ['a', 'b', 'c'], bars: {label: 'Orders', data: [13, 47, 61]}, line: {label: 'Rate', data: [3, 5, 9]}, lineUnit: '%'},
  play: async ({canvas, canvasElement}) => {
    await waitFor(async () => {
      const lines = [...canvasElement.querySelectorAll('svg line')].map((l) => l.getBoundingClientRect().top);
      const right = canvas.getAllByText(/%$/).map((l) => l.getBoundingClientRect());
      await expect(right.length).toBeGreaterThan(1);
      for (const r of right) await expect(Math.min(...lines.map((y) => Math.abs(y - (r.top + r.height / 2))))).toBeLessThan(2);
    });
  },
};

/** Series with no sample at all are an empty chart: the message shows and the name says so (not the title alone). */
export const OnlyMissingSamples: Story = {
  tags: ['!autodocs'],
  args: {labels: ['a', 'b'], bars: {label: 'Orders', data: [NaN, NaN]}, line: {label: 'Rate', data: [null as unknown as number]}},
  play: async ({canvasElement}) => { await expectEmptyNested(canvasElement); },
};
