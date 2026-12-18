import {expect, within} from 'storybook/test';
import {expectEmptyRoot} from '../../testing/expectChartEmpty';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {CirclePackChart, IcicleChart, WordCloudChart, ActivityRingsChart, SpiralChart} from './CirclePackChart';
import {packNodes, hierarchy, words, rings, spiralData, longLabels} from './sampleData';

const meta = {
  title: 'Charts/CirclePackChart',
  tags: ['autodocs'],
  component: CirclePackChart,
  args: {nodes: packNodes, size: 200, title: 'Repository size by area'},
  argTypes: {
    size: {control: {type: 'number', min: 120, max: 480, step: 10}},
    title: {control: 'text'},
  },
} satisfies Meta<typeof CirclePackChart>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const LongLabels: Story = {args: {nodes: longLabels.map((label, i) => ({label, value: 50 - i * 8})), size: 280}};
export const ManyPoints: Story = {args: {nodes: Array.from({length: 40}, (_, i) => ({label: `Item ${i + 1}`, value: 40 - i})), size: 320}};
/** No data: a message instead of an empty box that looks like a failed render. */
export const Empty: Story = {
  args: {nodes: []},
  play: async ({canvasElement, args}) => {
    await expectEmptyRoot(canvasElement, args.title);
    await expect(within(canvasElement).getByText('No data to show')).toBeVisible();
  },
};

export const Icicle: Story = {render: () => <IcicleChart root={hierarchy} title="Headcount hierarchy" />};
export const IcicleDeep: Story = {render: () => <IcicleChart root={hierarchy} depth={2} />};
export const IcicleEmpty: Story = {render: () => <IcicleChart />};
export const WordCloud: Story = {render: () => <WordCloudChart words={words} title="Most used terms" />};
export const WordCloudEmpty: Story = {render: () => <WordCloudChart words={[]} />};
export const ActivityRings: Story = {render: () => <ActivityRingsChart rings={rings} title="Daily goals" />};
export const ActivityRingsEmpty: Story = {render: () => <ActivityRingsChart rings={[]} />};
export const Spiral: Story = {render: () => <SpiralChart data={spiralData} turns={3} title="Seasonal pattern" />};
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
/** `labels` name the phases of one cycle around the rim, so the same month lines up on every turn. */
export const SpiralLabels: Story = {
  render: () => <SpiralChart data={spiralData} turns={3} labels={MONTHS} title="Seasonal pattern" />,
  play: async ({canvasElement}) => {
    for (const m of MONTHS) await expect(within(canvasElement).getByText(m)).toBeVisible();
    // The labels sit inside the chart's box rather than being clipped by its edge.
    const box = within(canvasElement).getByRole('img').getBoundingClientRect();
    for (const m of MONTHS) {
      const r = within(canvasElement).getByText(m).getBoundingClientRect();
      await expect(r.left).toBeGreaterThanOrEqual(box.left - 1);
      await expect(r.right).toBeLessThanOrEqual(box.right + 1);
    }
  },
};
export const SpiralEmpty: Story = {render: () => <SpiralChart data={[]} />};
