import {expect, spyOn, within} from 'storybook/test';
import {blend, contrastRatio} from './chartText';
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
/** No labels are drawn: the long names must still all reach the accessible name. */
export const LongLabels: Story = {
  args: {nodes: longLabels.map((label, i) => ({label, value: 50 - i * 8})), size: 280},
  play: async ({canvas}) => { await expect(canvas.getByRole('img').getAttribute('aria-label')).toContain(longLabels[0]!); },
};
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
/**
 * Every node is drawn: a node the spiral search could not place was dropped without a trace (two equal nodes
 * drew one circle, twenty drew eighteen).
 */
export const AllNodesPlaced: Story = {
  args: {nodes: Array.from({length: 20}, (_, i) => ({label: `Team ${i + 1}`, value: 10})), size: 200},
  play: async ({canvasElement, args}) => {
    await expect(canvasElement.querySelectorAll('circle')).toHaveLength(args.nodes!.length);
  },
};
/** Band names read at 4.5:1 on their band: onSurface on a full-strength series colour did not. */
export const IcicleLabelsReadable: Story = {
  render: () => <IcicleChart root={hierarchy} title="Headcount hierarchy" />,
  play: async ({canvasElement}) => {
    await within(canvasElement).findByText('Engineering');
    const rects = [...canvasElement.querySelectorAll('rect')];
    const names = ['Engineering', 'Sales', 'Support', 'Web', 'Mobile', 'Platform', 'EMEA', 'AMER'];
    const labels = names.map(n => within(canvasElement).queryByText(n)).filter((el): el is HTMLElement => !!el);
    await expect(labels.length).toBeGreaterThan(0);
    for (const el of labels) {
      const r = el.getBoundingClientRect(), mx = r.left + 4, my = r.top + r.height / 2;
      const band = rects.find(b => { const q = b.getBoundingClientRect(); return mx >= q.left && mx <= q.right && my >= q.top && my <= q.bottom; });
      await expect(band).toBeTruthy();
      let bg = 'rgb(255, 255, 255)';
      for (let n: Element | null = canvasElement; n; n = n.parentElement) { const c = getComputedStyle(n).backgroundColor; if (c && !/rgba\(.*,\s*0\)$/.test(c) && c !== 'transparent') { bg = c; break; } }
      const fill = blend(band!.getAttribute('fill')!, bg, Number(band!.getAttribute('fill-opacity') ?? 1));
      await expect(contrastRatio(getComputedStyle(el).color, fill)).toBeGreaterThanOrEqual(4.5);
    }
  },
};
export const IcicleDeep: Story = {render: () => <IcicleChart root={hierarchy} depth={2} />};
export const IcicleEmpty: Story = {
  render: () => <IcicleChart title="Icicle" />,
  play: async ({canvasElement}) => { await expectEmptyRoot(canvasElement, 'Icicle'); },
};
export const WordCloud: Story = {render: () => <WordCloudChart words={words} title="Most used terms" />};
export const WordCloudEmpty: Story = {
  render: () => <WordCloudChart words={[]} title="WordCloud" />,
  play: async ({canvasElement}) => { await expectEmptyRoot(canvasElement, 'WordCloud'); },
};
export const ActivityRings: Story = {render: () => <ActivityRingsChart rings={rings} title="Daily goals" />};
export const ActivityRingsEmpty: Story = {
  render: () => <ActivityRingsChart rings={[]} title="ActivityRings" />,
  play: async ({canvasElement}) => { await expectEmptyRoot(canvasElement, 'ActivityRings'); },
};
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
const FULL_MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
/** Full month names print whole: the fixed 28dp box cut anything past about four characters. */
export const SpiralLongLabels: Story = {
  render: () => <SpiralChart data={spiralData} turns={3} size={240} labels={FULL_MONTHS} title="Seasonal pattern" />,
  play: async ({canvasElement}) => {
    const box = within(canvasElement).getByRole('img').getBoundingClientRect();
    for (const m of FULL_MONTHS) {
      const el = within(canvasElement).getByText(m);
      await expect(el.scrollWidth).toBeLessThanOrEqual(el.clientWidth);
      const r = el.getBoundingClientRect();
      await expect(r.left).toBeGreaterThanOrEqual(box.left - 1);
      await expect(r.right).toBeLessThanOrEqual(box.right + 1);
      await expect(r.top).toBeGreaterThanOrEqual(box.top - 1);
      await expect(r.bottom).toBeLessThanOrEqual(box.bottom + 1);
    }
  },
};
const WIDE_PHASES = ['WWWWWW', 'MMMMMM', 'Wm%', 'Mass', 'Width', 'WMW'];
/** Phase labels of wide glyphs print whole: the box was an average glyph width plus 15%, which W and M exceed. */
export const SpiralWideLabels: Story = {
  render: () => <SpiralChart data={spiralData} turns={3} size={240} labels={WIDE_PHASES} title="Seasonal pattern" />,
  play: async ({canvasElement}) => {
    const box = within(canvasElement).getByRole('img').getBoundingClientRect();
    for (const m of WIDE_PHASES) {
      const el = within(canvasElement).getByText(m);
      await expect(el.scrollWidth).toBeLessThanOrEqual(el.clientWidth);
      const r = el.getBoundingClientRect();
      await expect(r.left).toBeGreaterThanOrEqual(box.left - 1);
      await expect(r.right).toBeLessThanOrEqual(box.right + 1);
    }
  },
};
/** The light theme's error colour. Turns are an order, not categories: the fourth turn was painted as an error. */
const ERROR_HEX = '#b3261e';
export const SpiralFourTurns: Story = {
  render: () => <SpiralChart data={spiralData} turns={4} title="Four cycles" />,
  play: async ({canvasElement}) => {
    const fills = [...canvasElement.querySelectorAll('path')].map(p => (p.getAttribute('fill') || '').toLowerCase());
    await expect(fills.length).toBe(spiralData.length);
    await expect(fills).not.toContain(ERROR_HEX);
  },
};
let cloudErrors: ReturnType<typeof spyOn> | undefined;
/** Two words with the same text are both drawn, with no duplicate-key warning. */
export const WordCloudDuplicateWords: Story = {
  beforeEach: () => { cloudErrors = spyOn(console, 'error'); return () => cloudErrors?.mockRestore(); },
  render: () => <WordCloudChart words={[{text: 'chart', value: 9}, {text: 'chart', value: 4}, {text: 'axis', value: 6}]} title="Terms" />,
  play: async ({canvasElement}) => {
    await expect(within(canvasElement).getAllByText('chart')).toHaveLength(2);
    await expect(cloudErrors).not.toHaveBeenCalled();
  },
};
export const SpiralEmpty: Story = {
  render: () => <SpiralChart data={[]} title="Spiral" />,
  play: async ({canvasElement}) => { await expectEmptyRoot(canvasElement, 'Spiral'); },
};
