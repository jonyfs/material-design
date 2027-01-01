import {View} from '../../rn';
import {expect, waitFor} from 'storybook/test';
import {expectEmptyNested} from '../../testing/expectChartEmpty';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {BarChart} from './BarChart';
import {LineChart} from './LineChart';
import {ThemeProvider} from '../../theme/ThemeProvider';
import {quarterSeries, quarters, longLabels, manyPointsSeries, manyLabels} from './sampleData';

const meta = {
  title: 'Charts/BarChart',
  tags: ['autodocs'],
  component: BarChart,
  args: {series: quarterSeries, labels: quarters, height: 180, orientation: 'vertical', stacked: false, grid: true, unit: 'k', title: 'Revenue by quarter'},
  argTypes: {
    orientation: {control: 'select', options: ['vertical', 'horizontal']},
    stacked: {control: 'boolean'},
    grid: {control: 'boolean'},
    height: {control: {type: 'number', min: 80, max: 480, step: 10}},
    unit: {control: 'text'},
    title: {control: 'text'},
  },
} satisfies Meta<typeof BarChart>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Stacked: Story = {args: {stacked: true}};
export const Horizontal: Story = {args: {orientation: 'horizontal', height: 220}};
export const LongLabels: Story = {args: {orientation: 'horizontal', series: [{label: 'Revenue', data: [88, 71, 55, 38, 21]}], labels: longLabels, height: 260}};
export const ManyPoints: Story = {args: {series: manyPointsSeries, labels: manyLabels, grid: false, title: 'Daily active users'}};
export const Empty: Story = {args: {series: [], labels: []}, play: async ({canvasElement}) => { await expectEmptyNested(canvasElement); }};

/** Locks the narrow case: labels thin out and the y gutter holds, instead of every label wrapping or overlapping. */
export const Narrow: Story = {
  render: (args) => <View style={{width: 240}}><BarChart {...args} /></View>,
};
/** Large values print compactly (1.2k, not 1200) so the gutter stays small. */
export const LargeValues: Story = {args: {series: quarterSeries.map(s => ({...s, data: s.data.map(v => v * 1000)})), labels: quarters, unit: ''}};
/** Right-to-left: the plot keeps its data order while the surrounding layout mirrors. */
export const RightToLeft: Story = {
  render: (args) => <View style={{direction: 'rtl'}}><BarChart {...args} /></View>,
};
/** A `labelSmall` drawn in capitals is measured in capitals, so no category label is cut (PR #473 N4). */
export const UppercaseLabels: Story = {
  args: {labels: ['mammoth', 'warmth', 'summer', 'women']},
  decorators: [(Frame) => <ThemeProvider typescale={{labelSmall: {textTransform: 'uppercase', letterSpacing: 2}}}><View style={{width: 360}}><Frame /></View></ThemeProvider>],
  play: async ({canvas}) => {
    const shown = await waitFor(async () => {
      const found = canvas.getAllByText(/^(mammoth|warmth|summer|women)$/);
      await expect(found.length).toBeGreaterThan(1);
      return found;
    });
    await waitFor(async () => { for (const l of shown) await expect(l.scrollWidth, `"${l.textContent}" is cut`).toBeLessThanOrEqual(l.clientWidth); });
  },
};

/** Capitals alone never cost a category its label: two that collide are both cut short, side by side (PR #499 W1). */
export const UppercaseLabelsCollide: Story = {
  tags: ['!autodocs'],
  args: {labels: ['Northern region', 'Southern region'], series: [{label: 'Revenue', data: [42, 61]}]},
  decorators: [(Frame) => <ThemeProvider typescale={{labelSmall: {textTransform: 'uppercase'}}}><View style={{width: 230}}><Frame /></View></ThemeProvider>],
  play: async ({canvas}) => {
    await waitFor(async () => {
      const [north, south] = [canvas.getByText('Northern region'), canvas.getByText('Southern region')].map((l) => l.getBoundingClientRect());
      await expect(north!.right).toBeLessThanOrEqual(south!.left + 0.5);
    });
  },
};

/** On a line chart the first and last slots reach almost across the plot: the cut labels still keep apart. */
export const UppercaseLabelsCollideOnLine: Story = {
  tags: ['!autodocs'],
  args: UppercaseLabelsCollide.args!,
  decorators: UppercaseLabelsCollide.decorators!,
  render: ({labels}) => <LineChart labels={labels!} series={[{label: 'Revenue', data: [42, 61]}]} />,
  play: UppercaseLabelsCollide.play!,
};

/** The category column of a horizontal chart is as much wider as capitals make its labels (PR #499 N3). */
export const UppercaseCategories: Story = {
  tags: ['!autodocs'],
  args: {orientation: 'horizontal', labels: ['web', 'app'], series: [{label: 'Revenue', data: [42, 61]}]},
  render: (args) => (
    <View style={{width: 360}}>
      <BarChart {...args} />
      <ThemeProvider typescale={{labelSmall: {textTransform: 'uppercase'}}}><BarChart {...args} labels={['WWW', 'www']} /></ThemeProvider>
    </View>
  ),
  play: async ({canvas}) => {
    // Compared with the same chart in the shipped theme, so the fonts of the machine do not set the number.
    await waitFor(async () => {
      const width = (text: string) => canvas.getByText(text).getBoundingClientRect().width;
      await expect(width('www')).toBeGreaterThan(width('web') + 2);
    });
  },
};
