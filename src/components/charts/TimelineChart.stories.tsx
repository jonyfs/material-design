import {View} from '../../rn';
import {expect, waitFor, within} from 'storybook/test';
import {expectEmptyRoot} from '../../testing/expectChartEmpty';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {TimelineChart, LorenzCurveChart, SmallMultiplesChart, BigNumberChart, RadialLineChart} from './TimelineChart';
import {timelineEvents, incomeValues, smallPanels, radarAxes, radarSeries} from './sampleData';

const meta = {
  title: 'Charts/TimelineChart',
  tags: ['autodocs'],
  component: TimelineChart,
  args: {events: timelineEvents, height: 120, ticks: ['Jan', 'Mar', 'May', 'Jul', 'Sep', 'Nov'], title: 'Release timeline'},
  argTypes: {
    height: {control: {type: 'number', min: 80, max: 400, step: 10}},
    ticks: {control: 'object'},
    min: {control: 'number'},
    max: {control: 'number'},
    title: {control: 'text'},
  },
} satisfies Meta<typeof TimelineChart>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const LongLabels: Story = {args: {events: timelineEvents.map((e, i) => ({...e, label: `${e.label}: stakeholder sign-off ${i + 1}`}))}};
export const ManyPoints: Story = {args: {height: 200, events: Array.from({length: 30}, (_, i) => ({label: `Event ${i + 1}`, at: i * 0.35, kind: i % 4 ? 'note' as const : 'milestone' as const}))}};
/** No data: a message instead of an empty box that looks like a failed render. */
export const Empty: Story = {
  args: {events: []},
  play: async ({canvasElement, args}) => {
    await expectEmptyRoot(canvasElement, args.title);
    await expect(within(canvasElement).getByText('No data to show')).toBeVisible();
  },
};

/** The light theme's error colour: no event, panel or curve is an error, so none may be drawn in it. */
const ERROR_HEX = '#b3261e';
const fills = (el: HTMLElement) => [...el.querySelectorAll('circle, path')].flatMap(n => [n.getAttribute('fill'), n.getAttribute('stroke')]).map(c => (c || '').toLowerCase());

/** `ticks` print along the axis, first at the start and last at the end. */
export const Ticks: Story = {
  play: async ({canvasElement}) => {
    for (const t of ['Jan', 'Mar', 'May', 'Jul', 'Sep', 'Nov']) await expect(await within(canvasElement).findByText(t)).toBeVisible();
  },
};
/**
 * Every event is the same kind of thing, so every event takes one role; milestone and note differ by fill.
 * Indexing the series palette per event put the fourth event in `error`.
 */
export const OneRolePerEvent: Story = {
  play: async ({canvasElement}) => {
    await waitFor(() => expect(canvasElement.querySelectorAll('circle').length).toBe(timelineEvents.length));
    await expect(fills(canvasElement)).not.toContain(ERROR_HEX);
  },
};

export const Lorenz: Story = {render: () => <LorenzCurveChart values={incomeValues} title="Income inequality" />};
export const LorenzNoGini: Story = {render: () => <LorenzCurveChart values={incomeValues} showGini={false} />};
/** Before layout (and in a zero-width box) the Gini is still a number: it is computed from the values, not the pixels. */
export const LorenzBeforeLayout: Story = {
  render: () => <View style={{width: 0, overflow: 'hidden'}}><LorenzCurveChart values={incomeValues} title="Income inequality" /></View>,
  play: async ({canvasElement}) => {
    const name = within(canvasElement).getByRole('img').getAttribute('aria-label') ?? '';
    await expect(name).toMatch(/Gini coefficient 0\.\d\d/);
    await expect(canvasElement.textContent).not.toContain('NaN');
  },
};
export const LorenzEmpty: Story = {render: () => <LorenzCurveChart values={[]} />};
export const SmallMultiples: Story = {render: () => <SmallMultiplesChart panels={smallPanels} title="Sales by region" />};
export const SmallMultiplesIndependent: Story = {render: () => <SmallMultiplesChart panels={smallPanels} columns={2} sharedScale={false} area={false} />};
/** The panels show one measure, so they share one role: colour per panel encoded nothing and put panel four in `error`. */
export const SmallMultiplesOneRole: Story = {
  render: () => <SmallMultiplesChart panels={smallPanels} title="Sales by region" />,
  play: async ({canvasElement}) => {
    await waitFor(() => expect(canvasElement.querySelectorAll('path').length).toBeGreaterThan(0));
    await expect(fills(canvasElement)).not.toContain(ERROR_HEX);
  },
};
export const SmallMultiplesEmpty: Story = {render: () => <SmallMultiplesChart panels={[]} />};
export const BigNumber: Story = {render: () => <BigNumberChart value="12,480" label="Active users" delta={8.2} improveWhen="up" trend={[3, 4, 4, 6, 5, 7, 8]} />};
export const BigNumberWorse: Story = {render: () => <BigNumberChart value={320} unit="ms" label="p95 latency" delta={14} improveWhen="down" trend={[2, 3, 3, 4, 6, 5, 7]} />};
/** The direction words default to English. Pass `deltaWords` to localize them, e.g. from your i18n layer:
 * `deltaWords={{up: t('chart.above'), down: t('chart.below')}}`. The words here are just a different pair. */
export const BigNumberCustomWords: Story = {
  parameters: {docs: {description: {story: 'The direction words default to English (above / below). The chart ships no translations: pass `deltaWords={{up: t("chart.above"), down: t("chart.below")}}` from your own i18n layer.'}}},
  render: () => <BigNumberChart value="12,480" label="Active users" delta={8.2} improveWhen="up" deltaWords={{up: 'higher', down: 'lower'}} trend={[3, 4, 4, 6, 5, 7, 8]} />,
};
export const BigNumberEmpty: Story = {render: () => <BigNumberChart />};
export const RadialLine: Story = {render: () => <RadialLineChart series={radarSeries} axes={radarAxes} title="Radial line" />};
export const RadialLineEmpty: Story = {render: () => <RadialLineChart series={[]} axes={[]} />};

/** Narrow container (240px): labels thin or wrap and nothing runs outside the box. */
export const Narrow: Story = {
  render: (args) => <View style={{width: 240}}><TimelineChart {...args} /></View>,
};
