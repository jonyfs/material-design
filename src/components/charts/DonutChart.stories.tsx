import {expect, within} from 'storybook/test';
import {expectEmptyRoot} from '../../testing/expectChartEmpty';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {DonutChart, GaugeChart, ChartLegend} from './DonutChart';
import {slices, longSlices} from './sampleData';

const meta = {
  title: 'Charts/DonutChart',
  tags: ['autodocs'],
  component: DonutChart,
  args: {slices, size: 160, thickness: 0.38, centerLabel: 'Visits', centerValue: '12.4k', unit: '%', title: 'Traffic sources'},
  argTypes: {
    size: {control: {type: 'number', min: 80, max: 400, step: 10}},
    thickness: {control: {type: 'range', min: 0.1, max: 0.9, step: 0.02}},
    centerLabel: {control: 'text'},
    centerValue: {control: 'text'},
    unit: {control: 'text'},
    title: {control: 'text'},
  },
} satisfies Meta<typeof DonutChart>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Thin: Story = {args: {thickness: 0.16}};
/** No labels are drawn: the long names must still all reach the accessible name. */
export const LongLabels: Story = {
  args: {slices: longSlices, size: 220},
  play: async ({canvas}) => { await expect(canvas.getByRole('img').getAttribute('aria-label')).toContain(longSlices[0]!.label); },
};
export const ManyPoints: Story = {args: {slices: Array.from({length: 16}, (_, i) => ({label: `Segment ${i + 1}`, value: 20 - i}))}};
/** No data: a message instead of an empty box that looks like a failed render. */
export const Empty: Story = {
  args: {slices: [], centerValue: undefined, centerLabel: undefined},
  play: async ({canvasElement, args}) => {
    const c = within(canvasElement);
    await expect(c.getByText('No data to show')).toBeVisible();
    await expectEmptyRoot(canvasElement, args.title);
    // One image named by the title and the message, as tall as the donut would be.
    const empty = c.getByRole('img', {name: 'Traffic sources. No data to show'});
    await expect(empty.getBoundingClientRect().height).toBe(160);
  },
};
/** Slices that are all zero are no data either: same empty state, same name, same height. */
export const EmptyAllZero: Story = {
  args: {slices: [{label: 'A', value: 0}, {label: 'B', value: 0}], size: 200, centerValue: undefined, centerLabel: undefined},
  play: async ({canvasElement, args}) => {
    const c = within(canvasElement);
    await expect(c.getByText('No data to show')).toBeVisible();
    await expectEmptyRoot(canvasElement, args.title);
    const empty = c.getByRole('img', {name: 'Traffic sources. No data to show'});
    await expect(empty.getBoundingClientRect().height).toBe(200);
  },
};

export const Gauge: Story = {render: () => <GaugeChart value={72} label="CPU" unit="%" />};
export const GaugeSecondary: Story = {render: () => <GaugeChart value={40} min={0} max={50} size={200} thickness={0.3} label="Latency" unit="ms" accent="secondary" />};
export const GaugeError: Story = {render: () => <GaugeChart value={94} label="Disk" unit="%" accent="error" />};
export const GaugeEmpty: Story = {render: () => <GaugeChart />};

export const Legend: Story = {render: () => <ChartLegend series={[{label: 'Direct', value: '38%'}, {label: 'Search', value: '27%'}, {label: 'Social', value: '18%'}]} />};
export const LegendColorOnly: Story = {render: () => <ChartLegend distinguishBy="color" series={[{label: 'Direct'}, {label: 'Search'}, {label: 'Social'}]} />};
/** `swatch="square"` for charts whose marks are squares (waffle): the key matches the mark's shape. */
export const LegendSquare: Story = {
  render: () => <ChartLegend distinguishBy="color" swatch="square" series={[{label: 'Done'}, {label: 'Blocked'}]} />,
  play: async ({canvasElement}) => {
    const items = within(canvasElement).getAllByRole('listitem');
    await expect(items).toHaveLength(2);
    for (const item of items) {
      await expect(item.querySelector('svg rect')).not.toBeNull();
      await expect(item.querySelector('svg path')).toBeNull();
    }
  },
};
export const LegendEmpty: Story = {render: () => <ChartLegend series={[]} />};
