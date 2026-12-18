import {View} from '../../rn';
import {expect, within} from 'storybook/test';
import {expectEmptyRoot} from '../../testing/expectChartEmpty';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {FunnelChart, WaterfallChart, SankeyChart, TreemapChart} from './FunnelChart';
import {funnelStages, waterfallSteps, sankeyLinks, treemapNodes, longLabels} from './sampleData';

const meta = {
  title: 'Charts/FunnelChart',
  tags: ['autodocs'],
  component: FunnelChart,
  args: {stages: funnelStages, height: 220, showRate: true, title: 'Signup funnel'},
  argTypes: {
    height: {control: {type: 'number', min: 100, max: 480, step: 10}},
    showRate: {control: 'boolean'},
    title: {control: 'text'},
  },
} satisfies Meta<typeof FunnelChart>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const WithoutRates: Story = {args: {showRate: false}};
export const LongLabels: Story = {args: {stages: longLabels.map((label, i) => ({label, value: 1000 - i * 180}))}};
/** No data: a message instead of an empty box that looks like a failed render. */
export const Empty: Story = {
  args: {stages: []},
  play: async ({canvasElement, args}) => {
    const c = within(canvasElement);
    await expect(c.getByText('No data to show')).toBeVisible();
    await expectEmptyRoot(canvasElement, args.title);
    await expect(c.getByRole('img', {name: 'Signup funnel. No data to show'})).toBeInTheDocument();
  },
};
/** Stages that are all zero are no data either: no bars scaled by a made-up 1, the empty state instead. */
export const EmptyAllZero: Story = {
  args: {stages: [{label: 'Visits', value: 0}, {label: 'Signups', value: 0}]},
  play: async ({canvasElement, args}) => {
    const c = within(canvasElement);
    await expect(c.getByText('No data to show')).toBeVisible();
    await expectEmptyRoot(canvasElement, args.title);
    await expect(c.queryByText('Visits')).toBeNull();
  },
};

export const Waterfall: Story = {render: () => <WaterfallChart steps={waterfallSteps} title="Monthly recurring revenue bridge" />};
export const WaterfallEmpty: Story = {render: () => <WaterfallChart steps={[]} />};
export const Sankey: Story = {render: () => <SankeyChart links={sankeyLinks} title="Visitor flow" />};
export const SankeyWide: Story = {render: () => <SankeyChart links={sankeyLinks} nodeWidth={24} height={300} />};
export const SankeyEmpty: Story = {render: () => <SankeyChart links={[]} />};
export const Treemap: Story = {render: () => <TreemapChart nodes={treemapNodes} title="Revenue by platform" />};
export const TreemapManyPoints: Story = {render: () => <TreemapChart nodes={Array.from({length: 40}, (_, i) => ({label: `Item ${i + 1}`, value: 100 - i * 2}))} height={320} />};
export const TreemapEmpty: Story = {render: () => <TreemapChart nodes={[]} />};

/** Narrow container (240px): labels thin or wrap and nothing runs outside the box. */
export const Narrow: Story = {
  render: (args) => <View style={{width: 240}}><FunnelChart {...args} /></View>,
};

/** A stage after an empty one has no conversion rate: it shows a dash, not its own value as a percentage. */
export const RateAfterEmptyStage: Story = {
  args: {stages: [{label: 'Visits', value: 100}, {label: 'Trials', value: 0}, {label: 'Paid', value: 5}], title: 'Funnel with a gap'},
  play: async ({canvasElement}) => {
    const name = within(canvasElement).getByRole('img').getAttribute('aria-label') ?? '';
    await expect(name).not.toContain('500 percent');
    await expect(canvasElement.textContent).not.toContain('500%');
    await expect(name).toContain('Paid: 5, no rate, previous stage is 0');
  },
};

/** A negative previous stage is announced with its real value, not as 0. */
export const RateAfterNegativeStage: Story = {
  args: {stages: [{label: 'Visits', value: 100}, {label: 'Refunds', value: -5}, {label: 'Paid', value: 3}], title: 'Funnel with a negative stage'},
  play: async ({canvasElement}) => {
    const name = within(canvasElement).getByRole('img').getAttribute('aria-label') ?? '';
    await expect(name).toContain('Paid: 3, no rate, previous stage is -5');
  },
};

/** A total step announces the running total it draws, not whatever `value` the caller left on it. */
export const WaterfallTotalSummary: Story = {
  render: () => <WaterfallChart title="Cash" steps={[{label: 'Start', value: 100}, {label: 'Costs', value: -30}, {label: 'Net', value: 0, total: true}]} />,
  play: async ({canvasElement}) => {
    await expect(within(canvasElement).getByRole('img').getAttribute('aria-label')).toContain('Net: total 70');
  },
};
