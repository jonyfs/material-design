import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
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
