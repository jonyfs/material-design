import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {expect, fn, spyOn, userEvent, within} from 'storybook/test';
import {View} from 'react-native';
import {ChartTooltip, ChartHitLayer, ChartHit, useChartSelection, type ChartDatum} from './ChartTooltip';

const describe = (d: ChartDatum) => [d.seriesLabel, d.label, d.value != null ? String(d.value) : null].filter(Boolean).join(' · ');

const meta = {
  title: 'Charts/ChartTooltip',
  tags: ['autodocs'],
  component: ChartTooltip,
  args: {
    active: {d: {seriesLabel: 'Revenue', label: 'Mar', value: 42}, x: 40, y: 70},
    describe,
    width: 320,
  },
  argTypes: {
    width: {control: {type: 'number', min: 0, max: 600, step: 10}},
  },
  decorators: [(Story) => <View testID="tooltip-frame" style={{height: 120, width: 320}}><Story /></View>],
} satisfies Meta<typeof ChartTooltip>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
/** Near the right edge the tooltip flips to the left of the mark. */
export const FlipsAtEdge: Story = {args: {active: {d: {seriesLabel: 'Revenue', label: 'December', value: 108}, x: 300, y: 70}}};
export const Hidden: Story = {args: {active: null}};
function Demo({onSelect}: {onSelect?: (d: ChartDatum) => void}) {
  const {active, hitProps, describe: desc} = useChartSelection(onSelect ? {onSelect} : {});
  const items = [{label: 'A', value: 10}, {label: 'B', value: 20}, {label: 'C', value: 30}];
  return (
    <View style={{height: 120, width: 320}}>
      <ChartHitLayer>
        {items.map((it, i) => <ChartHit key={i} {...hitProps({label: it.label, value: it.value, index: i}, {x: 20 + i * 90, y: 60, w: 60, h: 40})} />)}
      </ChartHitLayer>
      <ChartTooltip active={active} describe={desc} width={320} />
    </View>
  );
}
/** Hover, focus or press one of the invisible hit targets to see the tooltip driven by `useChartSelection`. */
export const WithHook: Story = {render: () => <Demo />};

const select = fn();
let keySpy: ReturnType<typeof spyOn> | undefined;
/**
 * Each mark is a button: at least 48dp in both axes and centred on the mark, activated by a press (pointer,
 * Enter or Space), never by a bare press-out, which a scroll gesture starting on a mark also produces.
 */
export const HitTargets: Story = {
  beforeEach: () => { select.mockClear(); keySpy = spyOn(console, 'error'); return () => keySpy?.mockRestore(); },
  render: () => <Demo onSelect={select} />,
  play: async ({canvasElement}) => {
    const buttons = within(canvasElement).getAllByRole('button');
    await expect(buttons).toHaveLength(3);
    for (const b of buttons) {
      const r = b.getBoundingClientRect();
      await expect(r.width).toBeGreaterThanOrEqual(48);
      await expect(r.height).toBeGreaterThanOrEqual(48);
    }
    // The 60x40 mark at y=60 is grown evenly: its centre stays at y=80.
    const frame = canvasElement.querySelector<HTMLElement>('[data-testid="tooltip-frame"]')!.getBoundingClientRect();
    const first = buttons[0].getBoundingClientRect();
    await expect(first.top + first.height / 2 - frame.top).toBeCloseTo(80, 0);
    // A press-in then press-out with no press (what a scroll that starts on a mark looks like) selects nothing.
    buttons[1].dispatchEvent(new PointerEvent('pointerdown', {bubbles: true}));
    buttons[1].dispatchEvent(new PointerEvent('pointercancel', {bubbles: true}));
    await expect(select).not.toHaveBeenCalled();
    // A pressed mark selects its datum.
    await userEvent.click(buttons[0]);
    await expect(select).toHaveBeenCalledTimes(1);
    await expect(select).toHaveBeenCalledWith(expect.objectContaining({label: 'A', value: 10}));
    // Enter on a focused mark selects it too.
    buttons[2].focus();
    await userEvent.keyboard('{Enter}');
    await expect(select).toHaveBeenLastCalledWith(expect.objectContaining({label: 'C', value: 30}));
    // No "key spread into JSX" warning: hitProps carries no key.
    await expect(keySpy).not.toHaveBeenCalledWith(expect.stringMatching(/key/), expect.anything(), expect.anything());
  },
};
