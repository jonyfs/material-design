import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {expect, fn, waitFor} from 'storybook/test';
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
