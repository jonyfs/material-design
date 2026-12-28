import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {View} from '../../rn';
import {expect, fn, waitFor, within} from 'storybook/test';
import {expectStateLayers} from '../../testing/expectStateLayer';
import {Icon} from '../core/Icon';
import {IconButton} from '../buttons/IconButton';
import {AppointmentCard} from './AppointmentCard';

const meta = {
  title: 'Collections/AppointmentCard',
  tags: ['autodocs'],
  component: AppointmentCard,
  args: {
    start: '2026-03-14T15:30:00Z',
    minutes: 45,
    client: {name: 'Maria Lopez'},
    services: ['Haircut', 'Blow dry'],
    staff: 'Ana',
    status: 'scheduled',
    price: 55,
    currency: 'USD',
    timeZone: 'UTC',
    locale: 'en-US',
  },
  argTypes: {
    status: {control: 'select', options: ['scheduled', 'confirmed', 'inService', 'done', 'noShow', 'cancelled']},
  },
} satisfies Meta<typeof AppointmentCard>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Confirmed: Story = {args: {status: 'confirmed'}};
export const InService: Story = {args: {status: 'inService'}};
export const Done: Story = {args: {status: 'done'}};
export const NoShow: Story = {args: {status: 'noShow'}};
export const Cancelled: Story = {args: {status: 'cancelled'}};
export const Pressable: Story = {args: {onPress: () => {}}};
export const LongText: Story = {
  args: {client: {name: 'Maria Fernanda de Albuquerque Lopez'}, services: ['Haircut and styling', 'Deep conditioning treatment', 'Beard trim'], staff: 'Ana Carolina', status: 'inService', onPress: () => {}},
};

const oneLine = async (canvas: HTMLElement, text: string) => {
  const el = Array.from(canvas.querySelectorAll<HTMLElement>('div')).find((d) => (d.textContent ?? '').replace(/\s/g, ' ') === text && d.children.length === 0);
  await expect(el).toBeTruthy();
  const line = parseFloat(getComputedStyle(el!).lineHeight);
  await expect(el!.getBoundingClientRect().height).toBeLessThan(line * 1.5);
};

/* #232: a 12-hour time ("03:30 PM") in titleMedium is wider than a fixed 52dp column; it must not wrap. */
export const TwelveHourTimeFits: Story = {
  play: async ({canvasElement}) => { await oneLine(canvasElement, '03:30 PM'); },
};

/* Control: a 24-hour locale still fits in one line. */
export const TwentyFourHourTimeFits: Story = {
  args: {locale: 'pt-BR'},
  play: async ({canvasElement}) => { await oneLine(canvasElement, '15:30'); },
};

/** Web: a pressable card shows the shared hover, focus and pressed layer, at the theme's opacities. */
export const StateLayers: Story = {
  args: {onPress: () => {}},
  play: async ({canvas}) => expectStateLayers(canvas.getByRole('button', {name: /Maria Lopez/}), {radius: 16}),
};
/** The focused card is raised for its ring; a control in the trailing slot stays on top of it and still takes the press. */
export const TrailingWhileFocused: Story = {
  args: {onPress: fn(), trailing: <IconButton icon={<Icon name="more_vert" />} accessibilityLabel="More" onPress={() => {}} />},
  play: async ({args, canvas, userEvent}) => {
    const more = canvas.getByRole('button', {name: 'More'});
    await userEvent.tab();
    await expect(canvas.getByRole('button', {name: /Maria Lopez/})).toHaveFocus();
    await waitFor(() => expect(canvas.getByRole('button', {name: /Maria Lopez/}).querySelector('[data-focus-ring]')).not.toBeNull());
    const r = more.getBoundingClientRect();
    await expect(more.contains(document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2))).toBe(true);
    await expect(args.onPress).not.toHaveBeenCalled();
  },
};

const box = (width: number) => (Story: React.ComponentType) => <View style={{width}}><Story /></View>;

/** Every visible piece has a width and lies inside the card: nothing is squeezed to nothing (#374). */
const readable = (width: number) => async ({canvas}: {canvas: ReturnType<typeof within>}) => {
  const card = canvas.getByRole('button', {name: /Maria Lopez/}).parentElement as HTMLElement;
  for (const text of ['Maria Lopez', 'Haircut · Blow dry', 'Scheduled']) {
    await waitFor(() => {
      const r = canvas.getByText(text).getBoundingClientRect(), c = card.getBoundingClientRect();
      expect(r.width).toBeGreaterThan(Math.min(60, width / 3));
      expect(r.left).toBeGreaterThanOrEqual(c.left);
      expect(r.right).toBeLessThanOrEqual(c.right + 0.5);
    });
  }
  /* One line each: a squeezed column wraps a name letter by letter. */
  await expect(canvas.getByText('Maria Lopez').getBoundingClientRect().height).toBeLessThan(30);
};

/** Below 360dp the card stacks: time, client, services, then status and price. */
export const Narrow: Story = {args: {onPress: () => {}}, decorators: [box(280)], play: readable(280)};
/** With nothing in the trailing slot a stacked card keeps no column or gap for it (PR #415 N2). */
export const NarrowWithoutTrailing: Story = {
  args: {onPress: () => {}},
  decorators: [box(280)],
  play: async ({canvas}) => {
    const card = canvas.getByRole('button', {name: /Maria Lopez/}).parentElement as HTMLElement;
    await waitFor(() => expect(canvas.getByText(/3:30/).textContent).toContain('45 min'));
    const stack = canvas.getByText('Maria Lopez').parentElement as HTMLElement;
    await expect(card.getBoundingClientRect().right - stack.getBoundingClientRect().right).toBeCloseTo(12, 0);
  },
};
/** As narrow as a calendar column. */
export const VeryNarrow: Story = {args: {onPress: () => {}}, decorators: [box(160)], play: readable(160)};
/** Narrow with a control in the trailing slot. */
export const NarrowWithTrailing: Story = {
  args: {onPress: () => {}, trailing: <IconButton icon={<Icon name="more_vert" />} accessibilityLabel="More" onPress={() => {}} />},
  decorators: [box(240)], play: readable(160),
};
/** At 600dp the card keeps the row layout with the avatar. */
export const Wide: Story = {
  args: {onPress: () => {}}, decorators: [box(600)],
  play: async ({canvas}) => {
    const name = canvas.getByText('Maria Lopez').getBoundingClientRect();
    const time = canvas.getByText(/3:30/).getBoundingClientRect();
    await expect(name.left).toBeGreaterThan(time.right);
  },
};

const isRow = (canvas: ReturnType<typeof within>) =>
  canvas.getByText(/Maria/).getBoundingClientRect().left > canvas.getByText(/3:30/).getBoundingClientRect().right;

/** The layout follows the width the parent offers, not the width of the card's own content. */
export const FollowsOfferedWidth: Story = {
  args: {onPress: () => {}},
  decorators: [(Story) => <View testID="box" style={{width: 800, alignItems: 'flex-start'}}><Story /></View>],
  play: async ({canvas}) => {
    const el = canvas.getByTestId('box');
    for (const [width, row] of [[800, true], [300, false], [800, true]] as const) {
      el.style.width = `${width}px`;
      await waitFor(() => expect(isRow(canvas)).toBe(row));
    }
  },
};

/** A scrollbar that appears with the row layout and goes with the stacked one does not make the card flip forever. */
export const SettlesBesideAScrollbar: Story = {
  args: {...LongText.args},
  decorators: [(Story) => <View testID="box" style={{width: 370}}><Story /></View>],
  play: async ({canvas}) => {
    const el = canvas.getByTestId('box'), card = el.firstElementChild as HTMLElement;
    /* Headless browsers hide scrollbars, so stand in for one: a card taller than 195px costs the parent 15px. */
    const bar = new ResizeObserver(() => { requestAnimationFrame(() => { el.style.width = card.offsetHeight > 195 ? '355px' : '370px'; }); });
    bar.observe(card);
    const pause = (ms: number) => new Promise((done) => setTimeout(done, ms));
    await pause(300);
    /* Each switch of layout swaps the content nodes, which frame sampling can miss. */
    let flips = 0;
    const seen = new MutationObserver(() => { flips++; });
    seen.observe(el, {childList: true, subtree: true});
    await pause(500);
    seen.disconnect();
    bar.disconnect();
    await expect(flips).toBe(0);
  },
};
