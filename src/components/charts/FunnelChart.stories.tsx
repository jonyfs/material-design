import {View} from '../../rn';
import {expect, waitFor, within} from 'storybook/test';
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
export const WaterfallEmpty: Story = {
  render: () => <WaterfallChart steps={[]} title="Waterfall" />,
  play: async ({canvasElement}) => { await expectEmptyRoot(canvasElement, 'Waterfall'); },
};
export const Sankey: Story = {render: () => <SankeyChart links={sankeyLinks} title="Visitor flow" />};
export const SankeyWide: Story = {render: () => <SankeyChart links={sankeyLinks} nodeWidth={24} height={300} />};
export const SankeyEmpty: Story = {
  render: () => <SankeyChart links={[]} title="Sankey" />,
  play: async ({canvasElement}) => { await expectEmptyRoot(canvasElement, 'Sankey'); },
};
export const Treemap: Story = {render: () => <TreemapChart nodes={treemapNodes} title="Revenue by platform" />};
export const TreemapManyPoints: Story = {render: () => <TreemapChart nodes={Array.from({length: 40}, (_, i) => ({label: `Item ${i + 1}`, value: 100 - i * 2}))} height={320} />};
export const TreemapEmpty: Story = {
  render: () => <TreemapChart nodes={[]} title="Treemap" />,
  play: async ({canvasElement}) => { await expectEmptyRoot(canvasElement, 'Treemap'); },
};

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

/** Category labels sit under their bars: the label row starts at the plot, not at the container edge. */
export const WaterfallLabelsUnderBars: Story = {
  render: () => <WaterfallChart steps={waterfallSteps} labels={waterfallSteps.map(s => s.label)} title="Bridge" />,
  play: async ({canvasElement}) => {
    await waitFor(() => expect(canvasElement.querySelectorAll('rect').length).toBe(waterfallSteps.length));
    const rects = [...canvasElement.querySelectorAll('rect')].map(r => r.getBoundingClientRect());
    for (const [i, s] of waterfallSteps.entries()) {
      const r = within(canvasElement).getByText(s.label).getBoundingClientRect();
      await expect(Math.abs(r.left + r.width / 2 - (rects[i]!.left + rects[i]!.width / 2))).toBeLessThan(2);
    }
  },
};

const ribbonEnds = (el: HTMLElement) => [...el.querySelectorAll('path')].map(p => {
  const n = (p.getAttribute('d') ?? '').match(/-?\d+(\.\d+)?/g)!.map(Number);
  return {left: n[n.length - 1]! - n[1]!};
});

/**
 * Ribbons and nodes use one scale: the ribbons leaving the source column are exactly as thick, together, as
 * that column's nodes. Ribbons were scaled by the taller column's gap count and fell short of the nodes.
 */
export const SankeyRibbonsFillNodes: Story = {
  render: () => <SankeyChart links={sankeyLinks} title="Visitor flow" />,
  play: async ({canvasElement}) => {
    await waitFor(() => expect(canvasElement.querySelectorAll('path').length).toBe(sankeyLinks.length));
    const ribbons = ribbonEnds(canvasElement).reduce((s, r) => s + r.left, 0);
    const nodes = [...canvasElement.querySelectorAll('rect')].filter(r => Number(r.getAttribute('x')) === 0)
      .reduce((s, r) => s + Number(r.getAttribute('height')), 0);
    await expect(Math.abs(ribbons - nodes)).toBeLessThan(0.5);
  },
};

/**
 * More nodes than the height holds gaps for (20 sources: 19 gaps of 8px would need 152px of 100): the gaps
 * shrink, so the value scale stays positive. It went negative, every node drew at its 2px floor whatever its
 * value and every ribbon had a negative thickness.
 */
export const SankeyManyNodesShort: Story = {
  render: () => <SankeyChart height={100} title="Crowded flow"
    links={Array.from({length: 20}, (_, i) => ({from: `Source ${i + 1}`, to: i % 2 ? 'Even' : 'Odd', value: i + 1}))} />,
  play: async ({canvasElement}) => {
    await waitFor(() => expect(canvasElement.querySelectorAll('path').length).toBe(20));
    const nodes = [...canvasElement.querySelectorAll('rect')].filter(r => Number(r.getAttribute('x')) === 0)
      .map(r => ({y: Number(r.getAttribute('y')), h: Number(r.getAttribute('height'))}));
    // Node height follows value (source 20 is twice source 10; before, both sat at the 2px floor), inside the chart.
    await expect(nodes[19]!.h).toBeGreaterThan(nodes[9]!.h * 1.5);
    for (const n of nodes) {
      await expect(n.y).toBeGreaterThanOrEqual(-0.01);
      await expect(n.y + n.h).toBeLessThanOrEqual(100.01);
    }
  },
};

/** Cells are named on the chart, not by colour alone; a label that would not fit its cell is left out. */
export const TreemapLabels: Story = {
  render: () => <TreemapChart nodes={treemapNodes} title="Revenue by platform" />,
  play: async ({canvasElement}) => {
    await waitFor(() => expect(within(canvasElement).getByText('Cloud')).toBeVisible());
    await expect(within(canvasElement).getByText('Mobile')).toBeVisible();
  },
};
/** Labels of wide glyphs are left out or whole, never cut: the fit check used an average glyph width. */
export const TreemapWideLabelsFit: Story = {
  render: () => <View style={{width: 320}}><TreemapChart nodes={Array.from({length: 24}, (_, i) => ({label: 'MW'.repeat(2 + (i % 5)), value: 100 - i * 3}))} height={260} /></View>,
  play: async ({canvasElement}) => {
    await waitFor(() => expect(canvasElement.querySelectorAll('rect').length).toBeGreaterThan(0));
    const labels = [...canvasElement.querySelectorAll<HTMLElement>('div')].filter(d => d.children.length === 0 && /^(MW)+$/.test(d.textContent ?? ''));
    await expect(labels.length).toBeGreaterThan(0);
    for (const el of labels) await expect(el.scrollWidth).toBeLessThanOrEqual(el.clientWidth + 0.5);
  },
};
export const TreemapLabelsFit: Story = {
  render: () => <View style={{width: 280}}><TreemapChart nodes={Array.from({length: 40}, (_, i) => ({label: `Item ${i + 1}`, value: 100 - i * 2}))} height={240} /></View>,
  play: async ({canvasElement}) => {
    await waitFor(() => expect(canvasElement.querySelectorAll('rect').length).toBeGreaterThan(0));
    const cells = [...canvasElement.querySelectorAll('rect')].map(r => r.getBoundingClientRect());
    const labels = [...canvasElement.querySelectorAll<HTMLElement>('div')].filter(d => d.children.length === 0 && /^Item \d+$/.test(d.textContent ?? ''));
    await expect(labels.length).toBeGreaterThan(0);
    for (const el of labels) {
      await expect(el.scrollWidth).toBeLessThanOrEqual(el.clientWidth + 0.5);
      const b = el.getBoundingClientRect();
      const inside = cells.some(c => b.left >= c.left - 0.5 && b.right <= c.right + 0.5 && b.top >= c.top - 0.5 && b.bottom <= c.bottom + 0.5);
      await expect(inside).toBe(true);
    }
  },
};
