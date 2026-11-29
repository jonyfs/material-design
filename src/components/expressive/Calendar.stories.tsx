import React from 'react';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {View} from '../../rn';
import {Calendar} from './Calendar';
import type {CalendarEvent} from './Calendar';

const events: CalendarEvent[] = [
  {id: 'standup', title: 'Team standup', start: '2026-11-02T09:00:00', end: '2026-11-02T09:30:00', rrule: 'FREQ=WEEKLY;COUNT=8', calendarId: 'work'},
  {id: 'design', title: 'Design review', start: '2026-11-04T14:00:00', end: '2026-11-04T15:30:00', calendarId: 'work', location: 'Room 4B'},
  {id: 'lunch', title: 'Lunch with Sam', start: '2026-11-05T12:00:00', end: '2026-11-05T13:00:00', calendarId: 'me', status: 'tentative'},
  {id: 'dentist', title: 'Dentist', start: '2026-11-10T08:30:00', end: '2026-11-10T09:30:00', calendarId: 'me'},
  {id: 'offsite', title: 'Company offsite', start: '2026-11-16', end: '2026-11-18', allDay: true, calendarId: 'work'},
  {id: 'launch', title: 'Launch call', start: '2026-11-12T16:00:00', end: '2026-11-12T17:00:00', calendarId: 'work', conferenceUrl: 'https://meet.example.com/launch'},
];
const calendars = [
  {id: 'work', name: 'Work', color: 'primary'},
  {id: 'me', name: 'Personal', color: 'tertiary'},
];

const meta = {
  title: 'Expressive/Calendar',
  component: Calendar,
  tags: ['autodocs'],
  args: {
    events,
    calendars,
    defaultView: 'week',
    defaultDate: '2026-11-12',
    now: new Date('2026-11-12T10:00:00').getTime(),
    locale: 'en',
    height: 640,
    holidays: false,
  },
  argTypes: {
    defaultView: {control: 'select', options: ['day', 'days', 'week', 'workweek', 'month', 'year', 'list', 'timeline']},
    density: {control: 'select', options: ['comfortable', 'compact']},
    hour12: {control: 'boolean'},
    hideWeekends: {control: 'boolean'},
    showWeekNumbers: {control: 'boolean'},
    readOnly: {control: 'boolean'},
    sidebar: {control: 'boolean'},
    fab: {control: 'boolean'},
    weekStart: {control: 'select', options: [0, 1]},
    onEventClick: {action: 'eventClick'},
    onViewChange: {action: 'viewChange'},
    onDateChange: {action: 'dateChange'},
  },
} satisfies Meta<typeof Calendar>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Week: Story = {};
export const Day: Story = {args: {defaultView: 'day'}};
export const WorkWeek: Story = {args: {defaultView: 'workweek'}};
export const Month: Story = {args: {defaultView: 'month'}};
export const Year: Story = {args: {defaultView: 'year'}};
export const List: Story = {args: {defaultView: 'list'}};
export const Compact: Story = {args: {density: 'compact', hour12: true}};
export const ReadOnly: Story = {args: {readOnly: true, fab: false}};
export const WithSidebarAndWeekNumbers: Story = {args: {defaultView: 'month', sidebar: true, showWeekNumbers: true, weekStart: 1}};
export const Resources: Story = {
  args: {
    defaultView: 'timeline',
    resources: [{id: 'r1', name: 'Room 4B', group: 'Meeting rooms'}, {id: 'r2', name: 'Room 5A', group: 'Meeting rooms'}],
    events: events.map((e) => (e.id === 'design' ? {...e, resourceId: 'r1'} : e)),
  },
};
export const Controlled: Story = {
  render: (args) => {
    const [view, setView] = React.useState<'week' | 'month'>('week');
    return <Calendar {...args} view={view} onViewChange={(v) => setView(v === 'month' ? 'month' : 'week')} />;
  },
};

/* ── one story per Material 3 window size class ──────────────────────────────────────────────────
   The Calendar reads its own width (onLayout), so each story only has to give it a viewport. The
   wrapper fills the preview, which is why `height` is '100%' here: a fixed 640 overflows a phone. */
const fill = (Story: React.ComponentType) => (
  <View style={{height: '100vh', marginTop: -24, marginBottom: -24, marginStart: -24, marginEnd: -24, padding: 8} as never}><Story /></View>
);
const viewport = (value: string) => ({globals: {viewport: {value, isRotated: false}}});

/** Compact (< 600 dp): three days, month as dots, swipe to move a period, no sidebar. */
export const PhoneCompact: Story = {args: {height: '100%', defaultView: 'week'}, decorators: [fill], ...viewport('mobile1')};
/** Compact month: dots instead of clipped titles; tap a day to open it. */
export const PhoneMonth: Story = {args: {height: '100%', defaultView: 'month'}, decorators: [fill], ...viewport('mobile1')};
/** Compact agenda: the list view is the natural phone layout. */
export const PhoneAgenda: Story = {args: {height: '100%', defaultView: 'list'}, decorators: [fill], ...viewport('mobile1')};
/** Medium (600 to 839 dp): full week, zoom controls, no sidebar. */
export const TabletMedium: Story = {args: {height: '100%', defaultView: 'week'}, decorators: [fill], ...viewport('tablet')};
/** Expanded (>= 840 dp): mini month and calendar list in a side panel beside the grid. */
export const DesktopExpanded: Story = {args: {height: '100%', defaultView: 'week', sidebar: true}, decorators: [fill], ...viewport('desktop')};
