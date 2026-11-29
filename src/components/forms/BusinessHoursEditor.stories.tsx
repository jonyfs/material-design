import React from 'react';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {BusinessHoursEditor, type DayHours} from './BusinessHoursEditor';

const day = (open: boolean, intervals = [{start: '09:00', end: '18:00'}]): DayHours => ({open, intervals});
const week: DayHours[] = [day(true), day(true), day(true), day(true), day(true), day(true, [{start: '10:00', end: '14:00'}]), day(false, [])];

const meta = {
  title: 'Forms/BusinessHoursEditor',
  component: BusinessHoursEditor,
  tags: ['autodocs'],
  args: {value: week, disabled: false},
  argTypes: {disabled: {control: 'boolean'}},
  render: (args) => {
    const [v, setV] = React.useState(args.value);
    return <BusinessHoursEditor {...args} value={v} onChange={setV} />;
  },
} satisfies Meta<typeof BusinessHoursEditor>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const WithBreak: Story = {
  args: {value: [day(true, [{start: '09:00', end: '12:00'}, {start: '13:00', end: '18:00'}]), ...week.slice(1)]},
};
export const InvalidIntervals: Story = {
  args: {value: [day(true, [{start: '18:00', end: '09:00'}]), day(true, [{start: '09:00', end: '12:00'}, {start: '11:00', end: '15:00'}]), ...week.slice(2)]},
};
export const PortugueseLabels: Story = {
  args: {
    weekdays: ['Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado', 'Domingo'],
    labels: {closed: 'Fechado', addBreak: 'Adicionar pausa', copy: 'Copiar para dias úteis'},
  },
};
export const ReadOnly: Story = {args: {disabled: true}};
