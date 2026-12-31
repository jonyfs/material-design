import React from 'react';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {Animated, Easing, Pressable, View} from '../../rn';
import {expect, fn, userEvent, waitFor, within} from 'storybook/test';
import {rtlDirOnly, rtlDirAndFlag} from '../../testing/rtlFrames';
import {expectKeyboardFocusLayer, expectPointerLayers, expectStateLayers, findStateLayers} from '../../testing/expectStateLayer';
import {clickAt, dragAcross, pause, pointAt} from '../../testing/pointerAt';
import {easing} from '../../theme/easing.js';
import {Calendar} from './Calendar';
import {hydrate} from '../../testing/hydrate';
import type {CalendarEvent} from './Calendar';
import {Text} from '../../rn';
import {useTheme} from '../../theme/ThemeProvider';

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
  tags: ['autodocs'],
  component: Calendar,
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
    rtl: {control: 'boolean'},
    hideWeekends: {control: 'boolean'},
    showWeekNumbers: {control: 'boolean'},
    readOnly: {control: 'boolean'},
    sidebar: {control: 'boolean'},
    fab: {control: 'boolean'},
    views: {control: 'check', options: ['day', 'days', 'week', 'workweek', 'month', 'year', 'list', 'timeline']},
    showEventDetails: {control: 'boolean'},
    searchable: {control: 'boolean'},
    selectedDate: {control: 'text'},
    onDaySelect: {control: false},
    isDayDisabled: {control: false},
    dayDescription: {control: false},
    weekStart: {control: 'select', options: [0, 1]},
    minEventHeight: {control: {type: 'number', min: 24, step: 4}},
    onEventClick: {action: 'eventClick'},
    onViewChange: {action: 'viewChange'},
    onDateChange: {action: 'dateChange'},
    eventActions: {control: false},
    onEventAction: {action: 'eventAction'},
  },
} satisfies Meta<typeof Calendar>;

export default meta;
type Story = StoryObj<typeof meta>;

/** English by default; pass `locale="pt-BR"` for the Portuguese strings. */
export const Default: Story = {};

/** An event time is short and fixed: it must never be ellipsized (the title yields instead). */
export const EventTimeNotClipped: Story = {
  play: async ({canvasElement}) => {
    await waitFor(() => {
      const times = [...canvasElement.querySelectorAll<HTMLElement>('*')].filter((n) => n.children.length === 0 && /^\d{1,2}:\d{2}/.test(n.textContent ?? '') && getComputedStyle(n).fontFamily.indexOf('Symbols') < 0);
      expect(times.length).toBeGreaterThan(0);
      for (const t of times) expect(t.scrollWidth).toBeLessThanOrEqual(t.clientWidth);
    });
  },
};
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
export const PhoneCompact: Story = {args: {height: '100%', defaultView: 'week'}, decorators: [fill], ...viewport('phone')};
/** Compact month: dots instead of clipped titles; tap a day to open it. */
export const PhoneMonth: Story = {args: {height: '100%', defaultView: 'month'}, decorators: [fill], ...viewport('phone')};
/** Compact agenda: the list view is the natural phone layout. */
export const PhoneAgenda: Story = {args: {height: '100%', defaultView: 'list'}, decorators: [fill], ...viewport('phone')};
/** Medium (600 to 839 dp): full week, zoom controls, no sidebar. */
export const TabletMedium: Story = {args: {height: '100%', defaultView: 'week'}, decorators: [fill], ...viewport('tablet')};
/** Expanded (>= 840 dp): mini month and calendar list in a side panel beside the grid. */
export const DesktopExpanded: Story = {args: {height: '100%', defaultView: 'week', sidebar: true}, decorators: [fill], ...viewport('desktop')};

/* ── copy and layout locks: nothing overlaps, nothing critical is cut off ─────────────────────── */
const longEvents: CalendarEvent[] = [
  {id: 'l1', title: 'Quarterly cross-functional planning workshop with the regional leadership teams', start: '2026-11-12T10:00:00', end: '2026-11-12T11:00:00', calendarId: 'work', location: 'Building 2, level 14, the large conference room by the west entrance'},
  {id: 'l2', title: 'Supercalifragilisticexpialidocious_unbreakable_title_without_spaces', start: '2026-11-12T10:30:00', end: '2026-11-12T11:30:00', calendarId: 'me'},
  {id: 'l3', title: 'Standup', start: '2026-11-12T10:00:00', end: '2026-11-12T10:15:00', calendarId: 'work'},
];
const manyEvents: CalendarEvent[] = Array.from({length: 14}, (_, i) => ({
  id: `m${i}`, title: `Event ${i + 1}`, start: '2026-11-12T09:00:00', end: '2026-11-12T10:00:00', calendarId: i % 2 ? 'me' : 'work',
}));
const fillRtl = (Story: React.ComponentType) => (
  <View {...({dir: 'rtl'} as object)} style={{height: '100vh', marginTop: -24, marginBottom: -24, marginStart: -24, marginEnd: -24, padding: 8} as never}><Story /></View>
);
/** Narrow column (320 dp wide), the smallest supported phone. */
const narrow = (Story: React.ComponentType) => (
  <View style={{width: 320, height: '100vh'} as never}><Story /></View>
);

/* ── #369: the empty-slot target sits beside the events, never around them ─────────────────────── */
/* react-native-web writes `aria-disabled` on a disabled Pressable, so an event inside one is announced as unavailable.
   `[tabindex]` catches the slot target itself in either mode: a Pressable has one even when it has no role. */
const nestingProblems = (root: HTMLElement, targets: HTMLElement[]) => targets
  .filter((el) => el.parentElement?.closest('[aria-disabled="true"], [role="button"], button, [tabindex]'))
  .map((el) => `${el.getAttribute('aria-label')} is nested in a pressable or disabled ancestor`);
const gridTargets = (root: HTMLElement, names: string[]) => [
  ...[...root.querySelectorAll<HTMLElement>('[role="button"][aria-label]')].filter((n) => names.some((name) => (n.getAttribute('aria-label') ?? '').startsWith(name))),
  ...root.querySelectorAll<HTMLElement>('[role="button"][aria-label^="+"]'),
];
const unnestedPlay = (names: string[], folded = false): Story['play'] => async ({canvasElement}) => {
  await waitFor(() => {
    /* the first paint uses the window width; judge only the narrow layout, three days */
    if (folded) expect(canvasElement.querySelectorAll('[role="button"][aria-label*=", Open "]:not([aria-label^="+"])')).toHaveLength(3);
    for (const name of names) expect(gridTargets(canvasElement, [name]).some((n) => (n.getAttribute('aria-label') ?? '').startsWith(name))).toBe(true);
    if (folded) expect(canvasElement.querySelector('[role="button"][aria-label^="+"]')).toBeTruthy();
  }, {timeout: 5000});
  await expect(nestingProblems(canvasElement, gridTargets(canvasElement, names))).toEqual([]);
};
/* 8 events at one hour of a 400dp week: one is drawn, the rest fold into a "+N" button */
const foldedDay: CalendarEvent[] = [...events, ...Array.from({length: 8}, (_, i) => ({id: `f${i}`, title: `Booking ${i + 1}`, start: '2026-11-12T09:00:00', end: '2026-11-12T10:00:00', calendarId: 'work'}))];
const narrowFrame = (Story: React.ComponentType) => <View style={{width: 400} as never}><Story /></View>;
/* 400dp shows three days from the anchor date */
const weekNames = ['Launch call', 'Booking'];
const roomArgs = {defaultView: 'timeline' as const, resources: [{id: 'r1', name: 'Room 4B'}], events: events.map((e) => ({...e, resourceId: 'r1'}))};

export const EventsNotNested: Story = {args: {events: foldedDay}, decorators: [narrowFrame], play: unnestedPlay(weekNames, true)};
export const ReadOnlyEventsNotNested: Story = {args: {events: foldedDay, readOnly: true}, decorators: [narrowFrame], play: unnestedPlay(weekNames, true)};
export const TimelineEventsNotNested: Story = {args: roomArgs, play: unnestedPlay(['Launch call'])};
export const ReadOnlyTimelineEventsNotNested: Story = {args: {...roomArgs, readOnly: true}, play: unnestedPlay(['Launch call'])};
/** The `c` key still opens quick add when the grid is not read-only. */
export const QuickAddByKey: Story = {
  play: async ({canvasElement}) => {
    (await waitFor(() => buttonLabelled(canvasElement, (l) => l.startsWith('Launch call')))).focus();
    await userEvent.keyboard('c');
    await within(canvasElement).findByRole('dialog');
  },
};

/** Long titles wrap inside their block and the toolbar title keeps its own space. */
export const LongTitles: Story = {args: {height: '100%', events: longEvents, defaultView: 'day'}, decorators: [fill], ...viewport('phone')};
/** Many overlapping events share the column, and month shows "+N more" instead of overflowing. */
export const ManyEvents: Story = {args: {height: '100%', events: manyEvents, defaultView: 'month'}, decorators: [fill], ...viewport('phone')};
/** 320 dp wide: toolbar, view picker and grid stay inside the container. */
export const NarrowWidth: Story = {args: {height: '100%', defaultView: 'week'}, decorators: [narrow]};
/** Right-to-left: the `rtl` prop mirrors chevrons, swipe and arrow keys; `dir="rtl"` on the wrapper mirrors the layout. */
export const RightToLeft: Story = {args: {height: '100%', defaultView: 'week', rtl: true}, decorators: [fillRtl], ...viewport('phone')};
/** Day view at 320 dp: the long date title is shortened by `compactTitle` (the year is dropped when it is the current one) so it fits on one line. */
export const DayNarrow: Story = {args: {height: '100%', defaultView: 'day'}, decorators: [narrow]};
/** Month at phone size with the FAB: the last week row stays clear of the button. */
export const MonthFabClearance: Story = {args: {height: 640, defaultView: 'month', fab: true}, decorators: [narrow]};
/** The new-event FAB gives hover, press and focus feedback with a state layer, not by dimming itself (#214). */
export const FabStateLayers: Story = {
  args: {height: 640, defaultView: 'month', fab: true},
  decorators: [narrow],
  play: async ({canvasElement}) => {
    const c = within(canvasElement);
    /* A press opens the quick-add sheet, which moves focus to its input. */
    await expectStateLayers(await c.findByRole('button', {name: /new event/i}), {focusAfterClick: false});
  },
};
/** No create control (`fab={false}`): the empty state does not point at one. */
export const EmptyStateNoFab: Story = {args: {height: '100%', events: [], defaultView: 'list', fab: false}, decorators: [fill], ...viewport('phone')};
/* ── #370, #373, #375: what an app can take away from the toolbar and the events ──────────────── */
const radios = (root: HTMLElement) => [...root.querySelectorAll<HTMLElement>('[role="radio"]')].map((r) => `${r.getAttribute('aria-label')}${r.getAttribute('aria-checked') === 'true' ? ' *' : ''}`);
const radiosAre = (root: HTMLElement, expected: string[]) => waitFor(() => expect(radios(root)).toEqual(expected));
const periodTitle = (root: HTMLElement) => within(root).getAllByRole('heading')[0]!.getAttribute('aria-label');
/* the agenda row names the time first */
const launchCall = (root: HTMLElement) => waitFor(() => buttonLabelled(root, (l) => l.includes('Launch call')));
const expandedFrame = (Story: React.ComponentType) => <View style={{width: 900} as never}><Story /></View>;
const compactWide = (Story: React.ComponentType) => <View style={{width: 400} as never}><Story /></View>;

/** `views` limits the picker and the keyboard shortcuts. A view that is not listed (here the default `week`) shows the first one. */
export const LimitedViews: Story = {
  args: {views: ['month', 'day'], onViewChange: fn()},
  decorators: [expandedFrame],
  play: async ({canvasElement, args}) => {
    await radiosAre(canvasElement, ['Month *', 'Day']);
    await expect(args.onViewChange).not.toHaveBeenCalled();
    buttonLabelled(canvasElement, (l) => l.startsWith('Today')).focus();
    await userEvent.keyboard('wyl');
    await radiosAre(canvasElement, ['Month *', 'Day']);
    await expect(args.onViewChange).not.toHaveBeenCalled();
    await userEvent.keyboard('d');
    await radiosAre(canvasElement, ['Month', 'Day *']);
  },
};
/** Without a day view, a press on a month day only moves the date: it does not jump to a view the app left out. */
export const LimitedViewsOpenDay: Story = {
  args: {views: ['month', 'year'], defaultView: 'month', sidebar: false, onViewChange: fn(), onDateChange: fn()},
  decorators: [expandedFrame],
  play: async ({canvasElement, args}) => {
    (await waitFor(() => buttonLabelled(canvasElement, (l) => l.includes('Friday, November 13')))).click();
    await waitFor(() => expect(args.onDateChange).toHaveBeenCalledWith('2026-11-13'));
    await expect(args.onViewChange).not.toHaveBeenCalled();
  },
};
/** One view leaves nothing to pick, so there is no picker. */
export const SingleView: Story = {
  args: {views: ['month']},
  play: async ({canvasElement}) => {
    await waitFor(() => expect(periodTitle(canvasElement)).toBe('November 2026'));
    await expect(within(canvasElement).queryByRole('radiogroup')).toBeNull();
  },
};
/** A phone hides the week and work week it cannot draw, and checks the three days it draws in their place. */
export const CompactViewPicker: Story = {
  decorators: [compactWide],
  play: async ({canvasElement}) => radiosAre(canvasElement, ['Day', '3 days *', 'Month', 'Year', 'List']),
};
/** A week-only choice keeps the three-day grid on a phone, and hands `week` back to the app. */
export const CompactWeekOnly: Story = {
  args: {views: ['week', 'month'], onViewChange: fn()},
  decorators: [compactWide],
  play: async ({canvasElement, args}) => {
    await radiosAre(canvasElement, ['3 days *', 'Month']);
    buttonLabelled(canvasElement, (l) => l === 'Month', 'radio').click();
    await radiosAre(canvasElement, ['3 days', 'Month *']);
    buttonLabelled(canvasElement, (l) => l === '3 days', 'radio').click();
    await radiosAre(canvasElement, ['3 days *', 'Month']);
    await expect(args.onViewChange).toHaveBeenLastCalledWith('week');
  },
};

/* a press, Enter and Space each open an event once; with the sheet off nothing else happens */
const detailsOffPlay = (find: (root: HTMLElement) => Promise<HTMLElement>): Story['play'] => async ({canvasElement, args}) => {
  await find(canvasElement);
  await pause(400); /* the first layout pass can rebuild the chips: take the event once it is stable */
  const ev = await find(canvasElement);
  await userEvent.click(ev);
  await expect(args.onEventClick).toHaveBeenCalledTimes(1);
  ev.focus();
  await userEvent.keyboard('{Enter}');
  await expect(args.onEventClick).toHaveBeenCalledTimes(2);
  await userEvent.keyboard(' ');
  await expect(args.onEventClick).toHaveBeenCalledTimes(3);
  await expect(within(canvasElement).queryByRole('dialog')).toBeNull();
  await expect(within(canvasElement).getByRole('button', {name: 'New event'})).toBeInTheDocument();
};
const detailsOff = {showEventDetails: false, onEventClick: fn()};
export const NoDetailsSheetWeek: Story = {args: detailsOff, play: detailsOffPlay(launchCall)};
export const NoDetailsSheetMonth: Story = {args: {...detailsOff, defaultView: 'month', height: 900, sidebar: false}, play: detailsOffPlay(launchCall)};
export const NoDetailsSheetList: Story = {args: {...detailsOff, defaultView: 'list'}, play: detailsOffPlay(launchCall)};
export const NoDetailsSheetResources: Story = {
  args: {...detailsOff, defaultView: 'timeline', resources: [{id: 'r1', name: 'Room 4B'}], events: events.map((e) => ({...e, resourceId: 'r1'}))},
  play: detailsOffPlay(launchCall),
};
export const NoDetailsSheetAllDay: Story = {
  args: {...detailsOff, defaultDate: '2026-11-16'},
  play: detailsOffPlay((root) => waitFor(() => buttonLabelled(root, (l) => l.startsWith('Company offsite')))),
};

/** `searchable={false}` removes the search button, and `/` opens nothing. */
export const NotSearchable: Story = {
  args: {searchable: false},
  play: async ({canvasElement}) => {
    const c = within(canvasElement);
    (await launchCall(canvasElement)).focus();
    await userEvent.keyboard('/');
    await expect(c.queryByRole('textbox')).toBeNull();
    await expect(c.queryByRole('button', {name: 'Search events'})).toBeNull();
  },
};

/** Dark mode: text takes its color from the theme. */
export const DarkMode: Story = {args: {height: '100%', defaultView: 'week'}, decorators: [fill], ...viewport('phone'), globals: {mode: 'dark', viewport: {value: 'mobile1', isRotated: false}}};
/** Empty state: says what is missing and what to do next. */
export const EmptyState: Story = {args: {height: '100%', events: [], defaultView: 'list'}, decorators: [fill], ...viewport('phone')};
/** Every user-facing string can be overridden through `labels`; blank values fall back to the default. */
export const CustomLabels: Story = {args: {height: '100%', defaultView: 'week', labels: {newEvent: 'Add event', today: 'Now', prev: 'Earlier', next: 'Later'}}, decorators: [fill], ...viewport('phone')};

/* ── direction: the root element decides when the `rtl` prop is not passed ─────────────────────────
   The previous-period chevron, the arrow keys of the month grid and the swipe all read ONE resolved direction:
   the `rtl` prop when given, otherwise the computed `direction` of the Calendar's root element, otherwise the
   React Native flag. A `dir="rtl"` page without the flag therefore mirrors the whole component. */
const phoneWidth = (Story: React.ComponentType) => <View style={{width: 400} as never}><Story /></View>;
const monthArgs = {height: 640, defaultView: 'month', sidebar: false, defaultDate: '2026-11-12'} as const;
const dayCell = (root: HTMLElement, prefix: string): HTMLElement => {
  const found = [...root.querySelectorAll<HTMLElement>('[aria-label]')].find((n) => (n.getAttribute('aria-label') ?? '').startsWith(prefix));
  if (!found) throw new Error('No day cell whose label starts with "' + prefix + '"');
  return found;
};
const glyph = (root: HTMLElement, name: string) => within(root).getByRole('button', {name}).textContent;
const chevronsPlay = (rtl: boolean): Story['play'] => async ({canvasElement}) => {
  await waitFor(() => expect(glyph(canvasElement, 'Previous period')).toBe(rtl ? 'chevron_right' : 'chevron_left'));
  await expect(glyph(canvasElement, 'Next period')).toBe(rtl ? 'chevron_left' : 'chevron_right');
};
/* In a mirrored grid the earlier day sits to the RIGHT, so ArrowRight steps back one day. */
const keysPlay = (rtl: boolean): Story['play'] => async ({canvasElement}) => {
  await waitFor(() => expect(glyph(canvasElement, 'Previous period')).toBe(rtl ? 'chevron_right' : 'chevron_left'));
  dayCell(canvasElement, 'Thursday, November 12').focus();
  await userEvent.keyboard('{ArrowRight}');
  await waitFor(() => expect(dayCell(canvasElement, rtl ? 'Wednesday, November 11' : 'Friday, November 13')).toHaveFocus());
};
/* A swipe toward the end of the line moves forward: drag left in LTR, drag right when mirrored. */
const swipePlay = (rtl: boolean): Story['play'] => async ({canvasElement}) => {
  await waitFor(() => expect(glyph(canvasElement, 'Previous period')).toBe(rtl ? 'chevron_right' : 'chevron_left'));
  /* the weekday header row is not pressable, so the pan responder (not a day cell) takes the gesture */
  const header = within(canvasElement).getAllByText('Sun')[0]?.parentElement?.parentElement as HTMLElement;
  await dragAcross(header, rtl ? 0.15 : 0.85, rtl ? 0.85 : 0.15);
  await waitFor(() => expect(within(canvasElement).getByRole('heading')).toHaveTextContent('December'));
};
const dirStory = (play: Story['play'], decorators: Story['decorators'], args: Story['args'] = {}): Story => ({args: {...monthArgs, ...args}, decorators, play});

export const ChevronsLtr: Story = dirStory(chevronsPlay(false), [phoneWidth]);
/** `dir="rtl"` without the React Native flag and without the `rtl` prop mirrors the chevrons. */
export const ChevronsRtlDirOnly: Story = dirStory(chevronsPlay(true), [phoneWidth, rtlDirOnly]);
export const ChevronsRtlDirAndFlag: Story = dirStory(chevronsPlay(true), [phoneWidth, rtlDirAndFlag]);
/** An explicit `rtl` prop wins over an LTR page. */
export const ChevronsRtlPropOnly: Story = dirStory(chevronsPlay(true), [phoneWidth], {rtl: true});
/** An explicit `rtl={false}` wins over an RTL page. */
export const ChevronsPropFalseInRtlPage: Story = dirStory(chevronsPlay(false), [phoneWidth, rtlDirAndFlag], {rtl: false});

export const KeysLtr: Story = dirStory(keysPlay(false), [phoneWidth]);
/** `dir="rtl"` without the flag and without the prop: ArrowRight moves to the previous day. */
export const KeysRtlDirOnly: Story = dirStory(keysPlay(true), [phoneWidth, rtlDirOnly]);
export const KeysRtlDirAndFlag: Story = dirStory(keysPlay(true), [phoneWidth, rtlDirAndFlag]);
export const KeysRtlPropOnly: Story = dirStory(keysPlay(true), [phoneWidth], {rtl: true});
export const KeysPropFalseInRtlPage: Story = dirStory(keysPlay(false), [phoneWidth, rtlDirAndFlag], {rtl: false});

export const SwipeLtr: Story = dirStory(swipePlay(false), [phoneWidth]);
/** `dir="rtl"` without the flag and without the prop: dragging right is the way forward. */
export const SwipeRtlDirOnly: Story = dirStory(swipePlay(true), [phoneWidth, rtlDirOnly]);
export const SwipeRtlDirAndFlag: Story = dirStory(swipePlay(true), [phoneWidth, rtlDirAndFlag]);
export const SwipeRtlPropOnly: Story = dirStory(swipePlay(true), [phoneWidth], {rtl: true});
export const SwipePropFalseInRtlPage: Story = dirStory(swipePlay(false), [phoneWidth, rtlDirAndFlag], {rtl: false});

const compactFrame = (Story: React.ComponentType) => <View style={{width: 400} as never}><Story /></View>;

/* ── state layers: hover 0.08, focus 0.10 (keyboard only, with the outward ring), pressed 0.10 ─────
   One story per kind of interactive cell. The layer sits on the shape of the cell (a square cell, a pill, a circle),
   inside the host, so the 48dp touch targets and the layout do not move. */
const innerRadius = (host: HTMLElement) => {
  const r = [host, ...host.querySelectorAll<HTMLElement>('*')].map((n) => parseFloat(getComputedStyle(n).borderTopLeftRadius)).find((v) => v > 0);
  return r ?? 0;
};
const buttonLabelled = (root: HTMLElement, match: (label: string) => boolean, role = 'button'): HTMLElement => {
  const found = [...root.querySelectorAll<HTMLElement>(`[role="${role}"]`)].find((n) => match(n.getAttribute('aria-label') ?? ''));
  if (!found) throw new Error('No ' + role + ' with the expected label');
  return found;
};
/* `square`: the layer fills the cell (radius 0) even though a shape inside the cell is round. */
const layersPlay = (find: (root: HTMLElement) => HTMLElement, programmaticFocus = false, square = false): Story['play'] => async ({canvasElement}) => {
  await waitFor(() => expect(find(canvasElement)).toBeTruthy());
  await pause(400); /* the first layout pass can rebuild the cells: take the host once it is stable */
  const host = find(canvasElement);
  await expectStateLayers(host, {radius: square ? 0 : innerRadius(host), programmaticFocus});
};
const today = (root: HTMLElement) => buttonLabelled(root, (l) => l.startsWith('Today'));
const exactDay = (root: HTMLElement) => buttonLabelled(root, (l) => l === 'Thursday, November 12, 2026');

/** The Today button (text pill) has hover, focus and pressed layers. */
export const StateLayersTodayButton: Story = {play: layersPlay(today)};
/** The compact Today button (calendar icon) has them too. */
export const StateLayersTodayIcon: Story = {decorators: [compactFrame], play: layersPlay(today)};
/* `view` is controlled in the cell stories that click: a click opens the day, which would otherwise swap the view and unmount the cell under test. */
/** A month grid day cell: a square layer over the whole cell. */
export const StateLayersMonthDay: Story = {args: {height: 640, view: 'month', sidebar: false, defaultDate: '2026-11-12'}, play: layersPlay((r) => buttonLabelled(r, (l) => /^(12, .*)?Thursday, November 12/.test(l)), true, true)};
/** A week column header (weekday and number). */
export const StateLayersDayHeader: Story = {play: layersPlay((r) => buttonLabelled(r, (l) => l === 'Thu 12, Open Thursday, November 12, 2026'), true, true)};
/** A year view month title. */
export const StateLayersYearMonth: Story = {args: {view: 'year', sidebar: false}, play: layersPlay((r) => buttonLabelled(r, (l) => l === 'November 2026'), false, true)};
/** A year view day: a circle the size of its heat fill. */
export const StateLayersYearDay: Story = {args: {view: 'year', sidebar: false}, play: layersPlay((r) => buttonLabelled(r, (l) => l.startsWith('Thursday, November 12')), true)};
/** A day of the sidebar mini month: a 28dp circle. */
export const StateLayersMiniMonthDay: Story = {args: {defaultView: 'week', sidebar: true}, play: layersPlay(exactDay, true)};
/** A view picker option: rounded to the chip, not to the 48dp row. */
export const StateLayersViewOption: Story = {play: layersPlay((r) => buttonLabelled(r, (l) => l === 'Month', 'radio'), true)};

/* ── #353: the remaining cells and actions have the same layers ─────────────────────────────────── */
/** An event block of the time grid (one roving tab stop, so it is focused by script after a key). */
export const StateLayersEventBlock: Story = {args: detailsOff, play: layersPlay((r) => buttonLabelled(r, (l) => l.startsWith('Launch call')), true)};
/** An all-day bar above the time grid. */
export const StateLayersAllDayBar: Story = {args: {...detailsOff, defaultDate: '2026-11-16'}, play: layersPlay((r) => buttonLabelled(r, (l) => l.startsWith('Company offsite')))};
/** The "+N" chip of a crowded column. The view is controlled, so a press does not swap it. */
export const StateLayersMore: Story = {args: {events: foldedDay, view: 'week'}, decorators: [narrowFrame], play: layersPlay((r) => buttonLabelled(r, (l) => l.startsWith('+')))};
/** A row of the agenda list. */
export const StateLayersListRow: Story = {args: {...detailsOff, defaultView: 'list'}, play: layersPlay((r) => buttonLabelled(r, (l) => l.includes('Launch call')), false, true)};
/** A bar of the resource timeline. */
export const StateLayersResourceBar: Story = {
  args: {...detailsOff, defaultView: 'timeline', resources: [{id: 'r1', name: 'Room 4B'}], events: events.map((e) => ({...e, resourceId: 'r1'}))},
  play: layersPlay((r) => buttonLabelled(r, (l) => l.startsWith('Launch call'))),
};
/** A calendar's checkbox in the sidebar. */
export const StateLayersCalendarToggle: Story = {args: {sidebar: true}, play: layersPlay((r) => buttonLabelled(r, (l) => l === 'Work', 'checkbox'), false, true)};
/** An event chip of the month grid: not a tab stop, so it has hover and pressed only. */
export const StateLayersMonthChip: Story = {
  args: {...detailsOff, defaultView: 'month', height: 900, sidebar: false},
  play: async ({canvasElement}) => {
    const find = () => buttonLabelled(canvasElement, (l) => l.includes('Launch call'));
    await waitFor(() => expect(find()).toBeTruthy());
    await pause(400);
    await expectPointerLayers(find());
  },
};

/* A press on these closes what holds them, so hover and keyboard focus are checked without one. */
const expectActionLayers = async (action: HTMLElement) => {
  await userEvent.hover(action);
  await waitFor(() => expect(findStateLayers(action)).toHaveLength(1));
  await userEvent.unhover(action);
  await waitFor(() => expect(findStateLayers(action)).toHaveLength(0));
  await userEvent.keyboard('{Shift}');
  action.focus();
  await expectKeyboardFocusLayer(action, {radius: innerRadius(action)});
  action.blur();
};

/** The text and filled buttons of the calendar's sheets. */
export const StateLayersSheetActions: Story = {
  play: async ({canvasElement}) => {
    const c = within(canvasElement);
    await userEvent.click(await c.findByRole('button', {name: 'New event'}));
    await pause(400);
    for (const name of ['Cancel', 'Save']) await expectActionLayers(await c.findByRole('button', {name}));
  },
};
/** Undo in the snackbar. */
export const StateLayersUndo: Story = {
  play: async ({canvasElement}) => {
    const launch = await waitFor(() => buttonLabelled(canvasElement, (l) => l.startsWith('Launch call')));
    launch.focus();
    await userEvent.keyboard('{Delete}');
    await expectActionLayers(await within(canvasElement).findByRole('button', {name: 'Undo'}));
  },
};

/* ── #233: layout and timing checks for the deferred Calendar review items ────────────────────────── */
/* A line of text is fully shown when its box is at least one line tall and sits inside its container. */
const inside = (inner: HTMLElement, outer: HTMLElement) => {
  const a = inner.getBoundingClientRect(); const b = outer.getBoundingClientRect();
  const line = parseFloat(getComputedStyle(inner).lineHeight);
  return a.height >= line - 0.5 && a.top >= b.top - 0.5 && a.bottom <= b.bottom + 0.5;
};
const textLeaves = (root: HTMLElement) => [...root.querySelectorAll<HTMLElement>('*')].filter((n) => n.children.length === 0 && (n.textContent ?? '').trim() !== '');

/** A 15-minute event is tall enough for its title line: the text is not cut off at the bottom. */
export const ShortEventNotClipped: Story = {
  args: {height: 640, events: longEvents, defaultView: 'day', defaultDate: '2026-11-12'},
  play: async ({canvasElement}) => {
    const ev = await waitFor(() => buttonLabelled(canvasElement, (l) => l.startsWith('Standup')));
    const title = textLeaves(ev).find((n) => n.textContent === 'Standup');
    await expect(title).toBeTruthy();
    await expect(inside(title!, ev)).toBe(true);
  },
};

const timelineResources = [{id: 'r1', name: 'Room 4B', group: 'Meeting rooms'}, {id: 'r2', name: 'Room 5A', group: 'Meeting rooms'}];
const timelineEvents: CalendarEvent[] = [
  {id: 't1', title: 'Board sync', start: '2026-11-12T14:00:00', end: '2026-11-12T15:00:00', calendarId: 'work', resourceId: 'r1'},
  {id: 't2', title: 'Hiring panel', start: '2026-11-12T09:00:00', end: '2026-11-12T10:00:00', calendarId: 'work', resourceId: 'r2'},
  {id: 't3', title: 'Vendor call', start: '2026-11-12T09:00:00', end: '2026-11-12T10:00:00', calendarId: 'me', resourceId: 'r2'},
  {id: 't4', title: 'Budget review', start: '2026-11-12T09:00:00', end: '2026-11-12T10:00:00', calendarId: 'work', resourceId: 'r2'},
  {id: 't5', title: 'Press briefing', start: '2026-11-12T09:30:00', end: '2026-11-12T10:30:00', calendarId: 'me', resourceId: 'r2'},
];
const timelineArgs = {height: 640, defaultView: 'timeline', resources: timelineResources, events: timelineEvents, sidebar: false} as const;

/** Right-to-left timeline: a booking sits under the hour it starts at, because the hour header mirrors too. */
export const TimelineRtl: Story = {
  args: timelineArgs,
  decorators: [rtlDirOnly],
  play: async ({canvasElement}) => {
    const bar = await waitFor(() => buttonLabelled(canvasElement, (l) => l.startsWith('Board sync')));
    const head = within(canvasElement).getByText('2 PM');
    const b = bar.getBoundingClientRect(); const h = head.getBoundingClientRect();
    const mid = (b.left + b.right) / 2;
    await expect(mid).toBeGreaterThanOrEqual(h.left);
    await expect(mid).toBeLessThanOrEqual(h.right);
  },
};

/** Right-to-left timeline: a tap on a free stretch of a row creates the event at the hour shown above that spot. */
export const TimelineRtlTapCreates: Story = {
  args: timelineArgs,
  decorators: [rtlDirOnly],
  play: async ({canvasElement}) => {
    const c = within(canvasElement);
    const track = (await waitFor(() => buttonLabelled(canvasElement, (l) => l.startsWith('Board sync')))).parentElement!;
    /* 9:06 sits 9.1 hours from the row's right edge under RTL (14:54 if the tap were read left to right) */
    await clickAt(track.firstElementChild as HTMLElement, 1 - 9.1 / 24);
    const dialog = await c.findByRole('dialog');
    await expect(dialog.textContent).toMatch(/9:00\sAM/);
  },
};

/** A click on a free slot of the day grid creates the event at the time under the pointer, not at midnight. */
export const DayTapCreatesAtPointer: Story = {
  args: {height: 640, defaultView: 'day', defaultDate: '2026-11-12', events: []},
  play: async ({canvasElement}) => {
    const c = within(canvasElement);
    const col = await waitFor(() => {
      const el = [...canvasElement.querySelectorAll<HTMLElement>('[tabindex="-1"]')].find((n) => n.getBoundingClientRect().height > 600);
      expect(el).toBeTruthy();
      return el!;
    });
    const r = col.getBoundingClientRect();
    await userEvent.pointer([{keys: '[MouseLeft]', target: col, coords: {clientX: r.left + r.width / 2, clientY: r.top + (r.height / 24) * 14.1}}]);
    const dialog = await c.findByRole('dialog');
    await expect(dialog.textContent).toMatch(/2:00\sPM/);
  },
};

/** Four overlapping bookings on one resource: the row grows so each bar still has room for its line of text. */
export const TimelineOverlapsReadable: Story = {
  args: timelineArgs,
  play: async ({canvasElement}) => {
    for (const name of ['Hiring panel', 'Vendor call', 'Budget review', 'Press briefing']) {
      const bar = await waitFor(() => buttonLabelled(canvasElement, (l) => l.startsWith(name)));
      const text = textLeaves(bar).find((n) => n.textContent === name);
      await expect(text).toBeTruthy();
      await expect(inside(text!, bar)).toBe(true);
    }
  },
};

/** The Undo snackbar waits behind a sheet: its timer does not run out while the sheet hides it. */
export const UndoOutlivesSheet: Story = {
  play: async ({canvasElement}) => {
    const c = within(canvasElement);
    const launch = await waitFor(() => buttonLabelled(canvasElement, (l) => l.startsWith('Launch call')));
    launch.focus();
    await userEvent.keyboard('{Delete}');
    await c.findByRole('button', {name: 'Undo'});
    buttonLabelled(canvasElement, (l) => l.startsWith('Dentist')).click();
    await c.findByRole('dialog');
    await pause(6500);
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(c.queryByRole('dialog')).toBeNull());
    await expect(c.getByRole('button', {name: 'Undo'})).toBeInTheDocument();
  },
};

/** The sheet scrim is not an accessibility element, so it does not carry the dialog's name a second time. */
export const SheetScrimUnnamed: Story = {
  play: async ({canvasElement}) => {
    const c = within(canvasElement);
    (await waitFor(() => buttonLabelled(canvasElement, (l) => l.startsWith('Dentist')))).click();
    const dialog = await c.findByRole('dialog');
    const name = dialog.getAttribute('aria-label');
    await expect(name).toBeTruthy();
    await expect([...canvasElement.querySelectorAll('[aria-label]')].filter((n) => n.getAttribute('aria-label') === name)).toEqual([dialog]);
  },
};

/** Year view on a 360dp phone: every day is a 48dp target (one month per row on compact widths). */
export const YearPhoneTargets: Story = {
  args: {height: 640, defaultView: 'year', sidebar: false},
  decorators: [(Story: React.ComponentType) => <View style={{width: 360} as never}><Story /></View>],
  play: async ({canvasElement}) => {
    /* the first pass draws at the window width; the Calendar's own width arrives with its first layout */
    await waitFor(() => {
      const r = buttonLabelled(canvasElement, (l) => l.startsWith('Thursday, November 12')).getBoundingClientRect();
      expect(Math.min(r.width, r.height)).toBeGreaterThanOrEqual(48);
    });
  },
};

/** With `minEventHeight={24}`, back-to-back 30-minute meetings stack in one column at the default zoom. */
export const BackToBackStack: Story = {
  args: {
    height: 640, defaultView: 'day', defaultDate: '2026-11-12', minEventHeight: 24,
    events: [
      {id: 'b1', title: 'Planning', start: '2026-11-12T09:00:00', end: '2026-11-12T09:30:00', calendarId: 'work'},
      {id: 'b2', title: 'Retro', start: '2026-11-12T09:30:00', end: '2026-11-12T10:00:00', calendarId: 'work'},
    ],
  },
  play: async ({canvasElement}) => {
    const a = (await waitFor(() => buttonLabelled(canvasElement, (l) => l.startsWith('Planning')))).getBoundingClientRect();
    const b = buttonLabelled(canvasElement, (l) => l.startsWith('Retro')).getBoundingClientRect();
    await expect(Math.abs(a.left - b.left)).toBeLessThan(1);
    await expect(Math.abs(a.width - b.width)).toBeLessThan(1);
    await expect(a.bottom).toBeLessThanOrEqual(b.top + 0.5);
  },
};

/* ── #220: stress, 1000+ events in one day and very long locations ────────────────────────────────── */
const STRESS_DAY = '2026-11-12';
const STRESS_COUNT = 1200;
const hhmm = (min: number) => `${String(Math.floor(min / 60)).padStart(2, '0')}:${String(min % 60).padStart(2, '0')}`;
const veryLongLocation = 'Building 2, level 14, the large conference room by the west entrance, past the reception desk and the second set of glass doors';
const unbreakableLocation = 'https://maps.example.com/place/headquarters_building_2_level_14_conference_room_west_entrance_reception';
/* 1200 events between 00:00 and 23:30, 30 to 90 minutes long: about 55 run at once, one cluster the whole day. */
const stressEvents: CalendarEvent[] = Array.from({length: STRESS_COUNT}, (_, i) => {
  const start = (i * 7) % 1320;
  return {
    id: `s${i}`, title: `Booking ${i + 1}`, start: `${STRESS_DAY}T${hhmm(start)}:00`, end: `${STRESS_DAY}T${hhmm(start + 30 + (i % 4) * 20)}:00`,
    calendarId: i % 2 ? 'me' : 'work', location: i % 5 ? undefined : i % 10 ? veryLongLocation : unbreakableLocation,
  };
});

/* The checks collect problems as strings and assert once: one `expect` per element would log thousands of interactions. */
const px = (r: DOMRect) => `${Math.round(r.left)}..${Math.round(r.right)} x ${Math.round(r.top)}..${Math.round(r.bottom)}`;
/* Every block has a finite, non-empty box inside the calendar, and no style resolved to NaN. */
const geometryProblems = (root: HTMLElement, blocks: HTMLElement[]) => {
  const cal = root.firstElementChild?.firstElementChild as HTMLElement ?? root;
  const r = cal.getBoundingClientRect();
  const out: string[] = [];
  for (const el of blocks) {
    const b = el.getBoundingClientRect();
    if (![b.left, b.top, b.width, b.height].every(Number.isFinite) || b.width <= 0 || b.height <= 0 || b.left < r.left - 0.5 || b.right > r.right + 0.5) {
      out.push(`${el.getAttribute('aria-label')}: ${px(b)} outside ${px(r)}`);
    }
  }
  if (/NaN/.test(root.innerHTML)) out.push('NaN in the markup');
  return out;
};
/* Text never spills out of its block: it fits, or an element between it and the block clips it. */
const spillProblems = (blocks: HTMLElement[]) => {
  const out: string[] = [];
  for (const block of blocks) {
    const b = block.getBoundingClientRect();
    for (const t of textLeaves(block)) {
      const a = t.getBoundingClientRect();
      if (a.left >= b.left - 0.5 && a.right <= b.right + 0.5 && a.top >= b.top - 0.5 && a.bottom <= b.bottom + 0.5) continue;
      let n: HTMLElement | null = t; let clipped = false;
      while (n && !clipped) { clipped = getComputedStyle(n).overflow !== 'visible'; if (n === block) break; n = n.parentElement; }
      if (!clipped) out.push(`"${t.textContent}" ${px(a)} spills out of ${px(b)}`);
    }
  }
  return out;
};
const eventsNamed = (root: HTMLElement, word: string) => [...root.querySelectorAll<HTMLElement>('[role="button"][aria-label]')].filter((n) => (n.getAttribute('aria-label') ?? '').includes(word));
const foldedChips = (root: HTMLElement) => [...root.querySelectorAll<HTMLElement>('[role="button"][aria-label^="+"]')];
const moreCount = (s: string) => Number(/^\+(\d+)/.exec(s.trim())?.[1] ?? NaN);
/* Render time: from mount until the layout passes every check (the first pass draws at the window width, the
   Calendar's own width arrives with its first layout). Measured on a laptop: week 230 to 610 ms, month 140 to 440 ms,
   list 70 to 310 ms, the high ends with the machine under heavy load. The budget only catches a pathological
   slowdown (an O(n²) layout of 1200 events takes seconds); it leaves room for a slow, busy CI runner. The day view
   (0.8 to 4.5 s) and the timeline (0.7 to 6.4 s, every booking mounted) are not timed here: under load they are
   too slow for a fast regression story. Numbers on #220. */
const RENDER_BUDGET_MS = 5000;
const stressPlay = (problems: (root: HTMLElement) => string[]): Story['play'] => async ({mount, canvasElement}) => {
  const t0 = performance.now();
  await mount();
  await waitFor(() => expect(problems(canvasElement)).toEqual([]), {timeout: 8000});
  const ms = performance.now() - t0;
  console.log(`[calendar-stress] ${STRESS_COUNT} events laid out in ${Math.round(ms)} ms`);
  await expect(ms).toBeLessThan(RENDER_BUDGET_MS);
};
/* tagged '!autodocs': a 1200-event calendar is a test, not a docs example */
const stressTags = ['!autodocs'];
const stressArgs = {height: 640, events: stressEvents, defaultDate: STRESS_DAY, sidebar: false} as const;
/* Day and week grids: every event is either drawn or counted in a "+N more" chip of its day. */
const gridProblems = (root: HTMLElement) => {
  const shown = eventsNamed(root, 'Booking ').filter((n) => !(n.getAttribute('aria-label') ?? '').startsWith('+'));
  const folded = foldedChips(root);
  const total = shown.length + folded.reduce((s, n) => s + moreCount(n.getAttribute('aria-label') ?? ''), 0);
  return [
    ...(folded.length ? [] : ['no "+N more" chip']),
    ...(total === STRESS_COUNT ? [] : [`${shown.length} drawn + folded = ${total}, not ${STRESS_COUNT}`]),
    ...geometryProblems(root, [...shown, ...folded]),
    ...spillProblems([...shown, ...folded]),
  ];
};

/** 1200 events in one day, week view: three columns at most per day, the rest in "+N more". At 1180dp a column
    is just wide enough for three, so the chip is at its narrowest (about 50dp): a four-digit count still fits it. */
export const ManyEventsWeek: Story = {
  tags: stressTags,
  args: {...stressArgs, defaultView: 'week'},
  decorators: [(Story: React.ComponentType) => <View style={{width: 1180} as never}><Story /></View>],
  /* the chip is under 72dp here, so its text is the bare count: "+1156", never "+1156 more" */
  play: stressPlay((root) => [
    ...gridProblems(root),
    ...foldedChips(root).map((n) => n.textContent?.trim() ?? '').filter((t) => !/^\+\d+$/.test(t)).map((t) => `narrow chip reads "${t}", expected the bare count`),
  ]),
};
/** 1200 events in one day, month view: a few chips, then "+N more" in the cell. */
export const ManyEventsMonth: Story = {
  tags: stressTags,
  args: {...stressArgs, defaultView: 'month'},
  play: stressPlay((root) => {
    const chips = eventsNamed(root, 'Booking ');
    const more = textLeaves(root).filter((n) => /^\+\d+/.test(n.textContent ?? ''));
    const label = more[0];
    if (more.length !== 1 || !label) return [`${more.length} "+N more" labels, expected 1`];
    const total = chips.length + moreCount(label.textContent ?? '');
    const button = label.closest<HTMLElement>('[role="button"]');
    return [
      ...(total === STRESS_COUNT ? [] : [`${chips.length} chips + more = ${total}, not ${STRESS_COUNT}`]),
      ...geometryProblems(root, chips),
      ...(button ? spillProblems([button, ...chips]) : [`"${label.textContent}" is not inside a button`]),
    ];
  }),
};
/** 1200 events in one day, list view: rows are windowed, so only the visible ones are mounted. */
export const ManyEventsList: Story = {
  tags: stressTags,
  args: {...stressArgs, defaultView: 'list'},
  play: stressPlay((root) => {
    const rows = eventsNamed(root, 'Booking ');
    return [...(rows.length > 0 && rows.length < 60 ? [] : [`${rows.length} rows mounted`]), ...geometryProblems(root, rows), ...spillProblems(rows)];
  }),
};
const longLocationEvents: CalendarEvent[] = [
  {id: 'loc1', title: 'Planning', start: '2026-11-12T09:00:00', end: '2026-11-12T10:00:00', calendarId: 'work', location: veryLongLocation},
  {id: 'loc2', title: 'Site visit', start: '2026-11-12T11:00:00', end: '2026-11-12T12:00:00', calendarId: 'me', location: unbreakableLocation},
];
/** A very long location, and one with no spaces, stay on one clipped line in the list row; the row keeps its height. */
export const LongLocations: Story = {
  args: {height: 640, events: longLocationEvents, defaultView: 'list', defaultDate: '2026-11-12'},
  decorators: [narrow],
  play: async ({canvasElement}) => {
    await waitFor(() => {
      const rows = eventsNamed(canvasElement, 'Building 2').concat(eventsNamed(canvasElement, 'maps.example.com'));
      expect([...(rows.length === 2 ? [] : [`${rows.length} rows`]), ...geometryProblems(canvasElement, rows), ...spillProblems(rows)]).toEqual([]);
    });
  },
};
/** The details sheet wraps a long location, even one with no spaces, inside the sheet. */
export const LongLocationDetails: Story = {
  args: {height: 640, events: longLocationEvents, defaultView: 'day', defaultDate: '2026-11-12'},
  decorators: [narrow],
  play: async ({canvasElement}) => {
    const c = within(canvasElement);
    (await waitFor(() => buttonLabelled(canvasElement, (l) => l.startsWith('Site visit')))).click();
    const dialog = await c.findByRole('dialog');
    const loc = textLeaves(dialog).find((n) => (n.textContent ?? '').includes('maps.example.com'));
    await expect(loc).toBeTruthy();
    await expect(spillProblems([dialog])).toEqual([]);
    await expect(loc!.scrollWidth).toBeLessThanOrEqual(loc!.clientWidth + 1);
  },
};

/** A new period arrives on the decelerating curve, for the slide and the fade. */
export const PeriodChangeEasing: Story = {
  tags: ['!autodocs'],
  args: {sidebar: false},
  globals: {motion: 'full'},
  play: async ({canvas}) => {
    const next = await canvas.findByRole('button', {name: 'Next period'});
    const animated = Animated as any;
    const original = animated.timing;
    const configs: any[] = [];
    animated.timing = (value: unknown, config: any) => { configs.push(config); return original(value, config); };
    try {
      await userEvent.click(next);
      await waitFor(() => expect(configs.map((c) => c.toValue)).toEqual([0, 1]));
      const curve = easing('standardDecelerate', Easing);
      for (const c of configs) for (const t of [0.2, 0.5, 0.8]) await expect(c.easing?.(t)).toBeCloseTo(curve(t), 5);
    } finally {
      animated.timing = original;
    }
  },
};

/* ── #371: a short event is still a 48dp target, and blocks are packed by the height they are drawn at ─ */
const at = (id: string, title: string, start: string, end: string): CalendarEvent => ({id, title, start: `2026-11-12T${start}`, end, calendarId: 'work'});
const shortEvents: CalendarEvent[] = [
  at('s1', 'Check in', '09:00:00', '2026-11-12T09:15:00'),
  at('s2', 'Coffee', '09:15:00', '2026-11-12T09:30:00'),
  at('s3', 'Night handover', '23:45:00', '2026-11-13T00:00:00'),
];
const block = (root: HTMLElement, name: string) => buttonLabelled(root, (l) => l.startsWith(name));
const shortPlay = (min: number): Story['play'] => async ({canvasElement}) => {
  await waitFor(() => expect(block(canvasElement, 'Night handover')).toBeTruthy());
  const [a, b, last] = ['Check in', 'Coffee', 'Night handover'].map((n) => block(canvasElement, n).getBoundingClientRect());
  for (const r of [a!, b!, last!]) await expect(r.height).toBeGreaterThanOrEqual(min - 0.5);
  const apart = a!.right <= b!.left + 0.5 || a!.bottom <= b!.top + 0.5;
  await expect(apart).toBe(true);
  /* the column is 24 hours tall: the block that ends at midnight does not hang below it */
  const column = block(canvasElement, 'Night handover').parentElement!.getBoundingClientRect();
  await expect(last!.bottom).toBeLessThanOrEqual(column.bottom + 1.5);
};
const shortArgs = {height: 640, defaultView: 'day', events: shortEvents} as const;
export const ShortEventTargets: Story = {args: {...shortArgs, events: shortEvents}, play: shortPlay(48)};
export const ShortEventTargetsZoomedOut: Story = {args: {...shortArgs, events: shortEvents, hourHeight: 24}, play: shortPlay(48)};
export const CustomMinEventHeight: Story = {args: {...shortArgs, events: shortEvents, minEventHeight: 72}, play: shortPlay(72)};

/* ── #372: `renderEvent` in the agenda and the resource timeline ────────────────────────────────── */
/* A marker drawn as a shape: text the event's spoken name does not contain would fail label-in-name. */
function Flag({id, title}: {id: string; title: string}) {
  const {colors} = useTheme();
  return (
    <View style={{flexDirection: 'row', alignItems: 'center', gap: 4}}>
      <Text style={{fontSize: 12, color: colors.onSurface}}>{title}</Text>
      <View testID={`flag-${id}`} style={{width: 8, height: 8, backgroundColor: colors.onSurface}} />
    </View>
  );
}
const flag: Story['args'] = {
  renderEvent: (o) => <Flag id={String(o.id)} title={o.title ?? ''} />,
};
export const RenderEventList: Story = {
  args: {...flag, defaultView: 'list'},
  play: async ({canvasElement}) => {
    const row = await waitFor(() => buttonLabelled(canvasElement, (l) => l.includes('Launch call')));
    await expect(row.querySelector('[data-testid="flag-launch"]')).toBeTruthy();
    await expect(row.textContent).toContain('Launch call');
    /* the row keeps its time, and the name still starts with it */
    await expect(row.textContent).toMatch(/4:00\sPM/);
    await expect(row.getAttribute('aria-label')).toMatch(/^4:00\sPM/);
  },
};
export const RenderEventResources: Story = {
  args: {...flag, defaultView: 'timeline', resources: [{id: 'r1', name: 'Room 4B'}], events: events.map((e) => ({...e, resourceId: 'r1'}))},
  play: async ({canvasElement}) => {
    const bar = await waitFor(() => buttonLabelled(canvasElement, (l) => l.startsWith('Launch call')));
    await expect(bar.querySelector('[data-testid="flag-launch"]')).toBeTruthy();
  },
};

/* Where a column has no room for two blocks (the week on a phone or a small tablet), the 48dp minimum gives way to the
   title line, so half hours in a row stay stacked instead of folding into "+N". */
const halfHours: CalendarEvent[] = [at('n1', 'Planning', '09:00:00', '2026-11-12T09:30:00'), at('n2', 'Retro', '09:30:00', '2026-11-12T10:00:00')];
const stackedPlay: Story['play'] = async ({canvasElement}) => {
  await pause(600); /* judge the measured width, not the first paint at the window width */
  await waitFor(() => expect(block(canvasElement, 'Retro')).toBeTruthy());
  const a = block(canvasElement, 'Planning').getBoundingClientRect(); const b = block(canvasElement, 'Retro').getBoundingClientRect();
  await expect(canvasElement.querySelector('[role="button"][aria-label^="+"]')).toBeNull();
  await expect(Math.abs(a.left - b.left)).toBeLessThan(1);
  await expect(a.bottom).toBeLessThanOrEqual(b.top + 0.5);
  await gapBetween(canvasElement, 'Planning', 'Retro');
};
const framed = (width: number) => [(Frame: React.ComponentType) => <View style={{width} as never}><Frame /></View>];
export const NarrowWeekShortEventsPhone: Story = {args: {height: 640, defaultView: 'week', events: halfHours}, decorators: framed(360), play: stackedPlay};
export const NarrowWeekShortEventsTablet: Story = {args: {height: 640, defaultView: 'week', events: halfHours}, decorators: framed(700), play: stackedPlay};

/* #420: one-hour events in a row fill their slots at the default zoom. A strip of surface parts them, and both keep the
   whole 48dp as their target. */
const gapBetween = async (root: HTMLElement, first: string, second: string) => {
  const a = block(root, first); const b = block(root, second);
  const painted = a.getBoundingClientRect().bottom - parseFloat(getComputedStyle(a).borderBottomWidth);
  await expect(b.getBoundingClientRect().top - painted).toBeGreaterThanOrEqual(1.9);
  await expect(getComputedStyle(a).borderBottomColor).not.toBe(getComputedStyle(a).backgroundColor);
};
export const BackToBackHoursGap: Story = {
  args: {height: 640, defaultView: 'day', events: [at('h1', 'Design review', '09:00:00', '2026-11-12T10:00:00'), at('h2', 'Sprint planning', '10:00:00', '2026-11-12T11:00:00')]},
  play: async ({canvasElement}) => {
    await waitFor(() => expect(block(canvasElement, 'Sprint planning')).toBeTruthy());
    for (const name of ['Design review', 'Sprint planning']) await expect(block(canvasElement, name).getBoundingClientRect().height).toBeGreaterThanOrEqual(47.5);
    await gapBetween(canvasElement, 'Design review', 'Sprint planning');
  },
};

/* A meeting that crosses midnight is judged by the part each day draws: 30 minutes here, stretched to 48dp, so the title
   keeps to one line and the time stays inside the block. */
export const OvernightShortSegments: Story = {
  args: {height: 640, defaultView: 'days', defaultDate: '2026-11-12', events: [at('o1', 'Overnight maintenance window for the payments database cluster', '23:30:00', '2026-11-13T00:30:00')]},
  decorators: framed(700),
  play: async ({canvasElement}) => {
    await pause(600);
    const blocks = await waitFor(() => {
      const found = canvasElement.querySelectorAll('[role="button"][aria-label^="Overnight maintenance"]');
      expect(found.length).toBe(2);
      return [...found];
    });
    for (const b of blocks) {
      const time = [...b.querySelectorAll('*')].find((n) => !n.children.length && /^11:30/.test(n.textContent ?? ''))!;
      await expect(time.getBoundingClientRect().bottom).toBeLessThanOrEqual(b.getBoundingClientRect().bottom + 0.5);
    }
  },
};

/* a "+N" or a day press never resolves to the view already on screen: what it folds away must become reachable */
const pressMore = async (root: HTMLElement) => (await waitFor(() => buttonLabelled(root, (l) => l.startsWith('+')), {timeout: 5000})).click();
const morePlay = (view: string): Story['play'] => async ({canvasElement, args}) => {
  await pause(400);
  await pressMore(canvasElement);
  await waitFor(() => expect(args.onViewChange).toHaveBeenCalledWith(view));
};
/** Folded events of the week open in the list when the app offers no day view. */
export const MoreWithoutDayView: Story = {args: {views: ['week', 'list'], events: foldedDay, onViewChange: fn()}, decorators: [narrowFrame], play: morePlay('list')};
/** A day view that still folds opens the list. */
export const MoreInDayView: Story = {args: {defaultView: 'day', events: [...foldedDay, ...foldedDay.filter((e) => String(e.id).startsWith('f')).map((e) => ({...e, id: `g${e.id}`}))], onViewChange: fn()}, decorators: framed(360), play: morePlay('list')};
/* enough earlier rows that the pressed day is not drawn until the list has scrolled to it */
const olderEvents: CalendarEvent[] = Array.from({length: 30}, (_, i) => ({id: `o${i}`, title: `Older ${i + 1}`, start: `2026-10-${String(i + 1).padStart(2, '0')}T09:00:00`, end: `2026-10-${String(i + 1).padStart(2, '0')}T10:00:00`, calendarId: 'work'}));
const focusedName = () => document.activeElement?.getAttribute('aria-label') ?? '';
const pressByKey = async (find: () => HTMLElement, key = '{Enter}') => {
  await pause(400);
  const target = await waitFor(find, {timeout: 5000});
  target.focus();
  await userEvent.keyboard(key);
};
/** "+N" by keyboard: focus goes to the first row of the pressed day in the list. */
export const MoreByKeyFocusesTheDay: Story = {
  args: {views: ['week', 'list'], events: [...olderEvents, ...foldedDay], onViewChange: fn(), onEventClick: fn()},
  decorators: [narrowFrame],
  play: async ({canvasElement, args}) => {
    await pressByKey(() => buttonLabelled(canvasElement, (l) => l.startsWith('+')));
    await waitFor(() => expect(args.onViewChange).toHaveBeenCalledWith('list'));
    await waitFor(() => expect(focusedName()).toMatch(/ Booking 1, Thursday, November 12/), {timeout: 5000});
    await expect(args.onEventClick).not.toHaveBeenCalled(); // the key that pressed "+N" opens nothing else
  },
};
/* "+N" is named for what its press does: the list, a day, or only a move of the date (#447 N2) */
const moreNamed = (args: NonNullable<Story['args']>, name: RegExp): Story => ({
  args: {events: foldedDay, ...args},
  decorators: [narrowFrame],
  play: async ({canvasElement}) => {
    await waitFor(() => expect(buttonLabelled(canvasElement, (l) => l.startsWith('+')).getAttribute('aria-label')).toMatch(name), {timeout: 5000});
  },
});
/** With no day view the press opens the list, and the name says so. */
export const MoreNamesTheList: Story = moreNamed({views: ['week', 'list']}, /^\+\d+ more, Show Thursday, November 12, 2026 in the list$/);
export const MoreNamesTheDay: Story = moreNamed({views: ['week', 'day', 'list']}, /^\+\d+ more, Open Thursday, November 12, 2026$/);
/** With no other view listed the press only moves the date. */
export const MoreWithoutAnotherView: Story = {
  args: {views: ['week'], events: foldedDay, onViewChange: fn(), onDateChange: fn()},
  decorators: [narrowFrame],
  play: async ({canvasElement, args}) => {
    await pause(400);
    const more = await waitFor(() => buttonLabelled(canvasElement, (l) => l.startsWith('+')), {timeout: 5000});
    await expect(more.getAttribute('aria-label')).toMatch(/^\+\d+ more, Go to Thursday, November 12, 2026$/);
    more.click();
    await waitFor(() => expect(args.onDateChange).toHaveBeenLastCalledWith('2026-11-12'));
    await expect(args.onViewChange).not.toHaveBeenCalled();
  },
};
/* October, not the current month, so a key that also pressed Today would show as a second date change */
const monthTitleByKey = (keys: string): Story => ({
  args: {defaultView: 'year', sidebar: false, onViewChange: fn(), onDateChange: fn()},
  decorators: [expandedFrame],
  play: async ({canvasElement, args}) => {
    const user = userEvent.setup();
    await pause(400);
    const title = await waitFor(() => buttonLabelled(canvasElement, (l) => l === 'October 2026'), {timeout: 5000});
    title.focus();
    await user.keyboard(keys);
    await waitFor(() => expect(args.onViewChange).toHaveBeenCalledWith('month'));
    await waitFor(() => expect(focusedName()).toMatch(/^Today/));
    await pause(200);
    await expect(args.onDateChange).toHaveBeenLastCalledWith('2026-10-01');
  },
});
/** A month opened from its title in the year view: focus goes to Today, not to the page. */
export const MonthTitleByKeyKeepsFocus: Story = monthTitleByKey('{Enter}');
export const MonthTitleBySpaceKeepsFocus: Story = monthTitleByKey(' ');
/** A held Enter does not go on to press Today. */
export const HeldEnterOnAMonthTitle: Story = monthTitleByKey('{Enter>2/}');
/* a day other than today, so a key that also pressed Today would show as a second date change */
const monthDayByKey = (key: string): Story => ({
  args: {defaultView: 'month', onViewChange: fn(), onDateChange: fn()},
  decorators: [expandedFrame],
  play: async ({canvasElement, args}) => {
    await pressByKey(() => {
      /* the month cell's name goes on after the date, unlike the sidebar's Today button */
      const cell = [...canvasElement.querySelectorAll<HTMLElement>('[role="button"][aria-label*="Tuesday, November 10, 2026, "]')].pop();
      if (!cell) throw new globalThis.Error('No day cell');
      return cell;
    }, key);
    await waitFor(() => expect(args.onViewChange).toHaveBeenCalledWith('day'));
    await waitFor(() => expect(focusedName()).toMatch(/^Today/));
    await pause(200);
    await expect(args.onDateChange).toHaveBeenLastCalledWith('2026-11-10');
  },
});
/** A month day opened by keyboard: its grid is gone, so focus goes to Today, not to the page. */
export const MonthDayByKeyKeepsFocus: Story = monthDayByKey('{Enter}');
/** The same with Space, which a button acts on when it is released. */
export const MonthDayBySpaceKeepsFocus: Story = monthDayByKey(' ');
/** A day header in the week opens the list when there is no narrower view. */
export const DayHeaderWithoutDayView: Story = {
  args: {views: ['week', 'list'], onViewChange: fn()},
  decorators: [expandedFrame],
  play: async ({canvasElement, args}) => {
    (await waitFor(() => buttonLabelled(canvasElement, (l) => l === 'Thu 12, Show Thursday, November 12, 2026 in the list'))).click();
    await waitFor(() => expect(args.onViewChange).toHaveBeenCalledWith('list'));
  },
};
/** Seven `days` are as wide as the week, so they are no way into one of its days. */
export const DayHeaderWithWideDays: Story = {
  args: {views: ['week', 'days', 'list'], days: 7, onViewChange: fn()},
  decorators: [expandedFrame],
  play: async ({canvasElement, args}) => {
    (await waitFor(() => buttonLabelled(canvasElement, (l) => l === 'Thu 12, Show Thursday, November 12, 2026 in the list'))).click();
    await waitFor(() => expect(args.onViewChange).toHaveBeenCalledWith('list'));
  },
};
/** November 2026 starts on a Sunday, so its title opens the first work week of the month. */
export const MonthTitleOpensWorkWeek: Story = {
  args: {views: ['workweek', 'year'], defaultView: 'year', sidebar: false, onViewChange: fn(), onDateChange: fn()},
  decorators: [expandedFrame],
  play: async ({canvasElement, args}) => {
    (await waitFor(() => buttonLabelled(canvasElement, (l) => l === 'November 2026'))).click();
    await waitFor(() => expect(args.onViewChange).toHaveBeenCalledWith('workweek'));
    await expect(args.onDateChange).toHaveBeenLastCalledWith('2026-11-02');
  },
};

/* A one-hour block is 48dp: two title lines and the time do not fit, so a long title keeps to one. */
const longTitle = 'Quarterly planning review for the payments and identity platform teams';
const timeInside = (name: string, time: RegExp, count: number): Story['play'] => async ({canvasElement}) => {
  await pause(600);
  const blocks = await waitFor(() => {
    const found = canvasElement.querySelectorAll(`[role="button"][aria-label^="${name}"]`);
    expect(found.length).toBe(count);
    return [...found];
  });
  for (const b of blocks) {
    const t = [...b.querySelectorAll('*')].find((n) => !n.children.length && time.test(n.textContent ?? ''))!;
    await expect(t.getBoundingClientRect().bottom).toBeLessThanOrEqual(b.getBoundingClientRect().bottom + 0.5);
  }
};
export const OneHourLongTitle: Story = {
  args: {height: 640, defaultView: 'days', events: [at('l1', longTitle, '09:00:00', '2026-11-12T10:00:00')]},
  decorators: framed(700),
  play: timeInside('Quarterly', /^9:00/, 1),
};
export const OvernightLongTitle: Story = {
  args: {height: 640, defaultView: 'days', events: [at('l2', longTitle, '23:00:00', '2026-11-13T01:00:00')]},
  decorators: framed(700),
  play: timeInside('Quarterly', /^11:00/, 2),
};

/* #434 N1: an opaque `renderEvent` must not hide the focus ring, so the layer is drawn after it */
const opaque: Story['args'] = {
  renderEvent: (o) => <View testID={`opaque-${o.id}`} style={{position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, backgroundColor: 'gray'}} />,
};
const ringAbove = (label: string): Story['play'] => async ({canvasElement}) => {
  await pause(600);
  const find = () => buttonLabelled(canvasElement, (l) => l.includes(label));
  const host = await waitFor(find);
  await userEvent.keyboard('{Shift}');
  host.focus();
  await waitFor(() => expect(host.querySelector('[data-focus-ring]')).toBeTruthy());
  const content = host.querySelector('[data-testid="opaque-launch"]')!;
  await expect(content.compareDocumentPosition(host.querySelector('[data-focus-ring]')!) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
};
export const RenderEventBlockRing: Story = {args: opaque, play: ringAbove('Launch call')};
export const RenderEventListRing: Story = {args: {...opaque, defaultView: 'list'}, play: ringAbove('Launch call')};
export const RenderEventResourcesRing: Story = {
  args: {...opaque, defaultView: 'timeline', resources: [{id: 'r1', name: 'Room 4B'}], events: events.map((e) => ({...e, resourceId: 'r1'}))},
  play: ringAbove('Launch call'),
};

/* #407: the fade and slide belong to a change of view or period, so a mount starts none. The animation is held, so the
   main view keeps whatever opacity the component leaves it with. */
let transitions = 0;
let release = () => {};
const holdTransitions = () => {
  const animated = Animated as {parallel: (list: unknown) => {start: () => void}};
  const real = animated.parallel;
  transitions = 0;
  animated.parallel = (list) => ({start: () => { transitions += 1; release = () => real(list).start(); }, stop: () => {}, reset: () => {}});
  return () => { animated.parallel = real; };
};
/** The opacity of the view that slides and fades. There is exactly one, or a check on it would pass on nothing. */
const viewOpacity = async (root: HTMLElement) => {
  const views = Array.from(root.querySelectorAll<HTMLElement>('[style*="translateX"]')).filter((el) => el.style.opacity !== '');
  await expect(views).toHaveLength(1);
  return views[0]!.style.opacity;
};

export const HydratedUnderReducedMotion: Story = {
  tags: ['!autodocs'],
  beforeEach: holdTransitions,
  play: async ({args}) => {
    const page = await hydrate(<Calendar {...args} />, true);
    try {
      await expect(await viewOpacity(page.container)).toBe('1');
      await expect(transitions).toBe(0);
      await expect(page.errors).toEqual([]);
    } finally {
      page.unmount();
    }
  },
};

export const FadesOnChangeNotOnMount: Story = {
  tags: ['!autodocs'],
  args: {sidebar: false},
  globals: {motion: 'full'},
  beforeEach: holdTransitions,
  play: async ({canvas, canvasElement}) => {
    const next = await canvas.findByRole('button', {name: 'Next period'});
    await expect(await viewOpacity(canvasElement)).toBe('1');
    await expect(transitions).toBe(0);
    await userEvent.click(next);
    await waitFor(() => expect(transitions).toBe(1));
    await expect(await viewOpacity(canvasElement)).toBe('0.4');
    /* Let it finish: the accessibility check reads the page at rest. */
    release();
    await waitFor(async () => expect(await viewOpacity(canvasElement)).toBe('1'));
    /* So does another view. */
    await userEvent.click(canvas.getByRole('radio', {name: /month/i}));
    await waitFor(() => expect(transitions).toBe(2));
    await expect(await viewOpacity(canvasElement)).toBe('0.6');
    release();
    await waitFor(async () => expect(await viewOpacity(canvasElement)).toBe('1'));
  },
};

/** The offset the sliding view starts from: its side says which way the dates moved. */
const slideOffset = (root: HTMLElement) => new DOMMatrix(
  Array.from(root.querySelectorAll<HTMLElement>('[style*="translateX"]')).find((el) => el.style.opacity !== '')!.style.transform,
).m41;

function ControlledDate(args: React.ComponentProps<typeof Calendar>) {
  const [date, setDate] = React.useState('2026-11-12');
  const [follows, setFollows] = React.useState(true);
  const {colors} = useTheme();
  const ink = {color: colors.onSurface};
  return (
    <View style={{height: 640}}>
      <Pressable accessibilityRole="button" onPress={() => setDate('2026-10-12')}><Text style={ink}>Show October</Text></Pressable>
      <Pressable accessibilityRole="button" onPress={() => setFollows(false)}><Text style={ink}>Keep the date</Text></Pressable>
      <Calendar {...args} date={date} onDateChange={(d) => { if (follows) setDate(d); }} />
    </View>
  );
}

/** A controlled `date` slides the way the dates moved, whatever button was pressed before. */
export const ControlledDateSlidesItsOwnWay: Story = {
  tags: ['!autodocs'],
  args: {sidebar: false, defaultView: 'month'},
  render: (args) => <ControlledDate {...args} />,
  globals: {motion: 'full'},
  beforeEach: holdTransitions,
  play: async ({canvas, canvasElement}) => {
    const press = async (name: string) => { await userEvent.click(await canvas.findByRole('button', {name})); };
    const settle = async () => { release(); await waitFor(async () => expect(await viewOpacity(canvasElement)).toBe('1')); };
    await press('Next period');
    await waitFor(() => expect(transitions).toBe(1));
    await expect(slideOffset(canvasElement)).toBe(24);
    await settle();
    await press('Show October');
    await waitFor(() => expect(transitions).toBe(2));
    await expect(slideOffset(canvasElement)).toBe(-24);
    await settle();
  },
};

/** A Next the parent ignores leaves nothing behind for its later change. */
export const IgnoredNextLeavesNoDirection: Story = {
  ...ControlledDateSlidesItsOwnWay,
  play: async ({canvas, canvasElement}) => {
    const press = async (name: string) => { await userEvent.click(await canvas.findByRole('button', {name})); };
    await press('Keep the date');
    await press('Next period');
    await expect(transitions).toBe(0);
    await press('Show October');
    await waitFor(() => expect(transitions).toBe(1));
    await expect(slideOffset(canvasElement)).toBe(-24);
    release();
    await waitFor(async () => expect(await viewOpacity(canvasElement)).toBe('1'));
  },
};

function MovableDate(args: React.ComponentProps<typeof Calendar>) {
  const [date, setDate] = React.useState('2026-11-12');
  const {colors} = useTheme();
  const ink = {color: colors.onSurface};
  return (
    <View style={{height: 640}}>
      <View style={{flexDirection: 'row', flexWrap: 'wrap', gap: 8}}>
        {['2026-11-12', '2026-11-13', '2026-11-19', '2026-12-03', '2026-12-10', '2027-01-04'].map((k) => (
          <Pressable key={k} accessibilityRole="button" onPress={() => setDate(k)}><Text style={ink}>Move to {k}</Text></Pressable>
        ))}
      </View>
      <Text style={ink}>Date: {date}</Text>
      <Calendar {...args} date={date} onDateChange={setDate} />
    </View>
  );
}

/** Each step is a controlled `date` and the side it slides in from: 24 forward, -24 back, 0 for no movement at all. */
const movesStory = (view: 'day' | 'days' | 'week' | 'workweek' | 'month' | 'year' | 'list', steps: Array<[string, -24 | 0 | 24]>): Story => ({
  tags: ['!autodocs'],
  args: {sidebar: false, defaultView: view},
  render: (args) => <MovableDate {...args} />,
  globals: {motion: 'full'},
  beforeEach: holdTransitions,
  play: async ({canvas, canvasElement}) => {
    /* Below the compact width a week is drawn as three days, which move with any date. */
    if (view === 'week' || view === 'workweek') {
      await pause(300);
      await expect(canvas.getByRole('radio', {name: view === 'week' ? /^week$/i : /^work week$/i})).toBeChecked();
    }
    let expected = 0;
    for (const [date, offset] of steps) {
      await userEvent.click(await canvas.findByRole('button', {name: `Move to ${date}`}));
      await canvas.findByText(`Date: ${date}`);
      if (offset) expected += 1;
      else await pause(100);
      await waitFor(() => expect(transitions).toBe(expected));
      if (offset) {
        await expect(slideOffset(canvasElement)).toBe(offset);
        release();
      }
      await waitFor(async () => expect(await viewOpacity(canvasElement)).toBe('1'));
    }
  },
});

/** A date that stays in the drawn week, month or year moves nothing; leaving it slides. */
export const WeekSlidesOnlyToAnotherWeek: Story = movesStory('week', [['2026-11-13', 0], ['2026-11-19', 24], ['2026-11-13', -24], ['2026-11-12', 0]]);
export const WorkWeekSlidesOnlyToAnotherWeek: Story = movesStory('workweek', [['2026-11-13', 0], ['2026-11-19', 24], ['2026-11-13', -24], ['2026-11-12', 0]]);
export const MonthSlidesOnlyToAnotherMonth: Story = movesStory('month', [['2026-11-19', 0], ['2026-12-03', 24], ['2026-12-10', 0], ['2026-11-12', -24]]);
export const YearSlidesOnlyToAnotherYear: Story = movesStory('year', [['2026-12-03', 0], ['2027-01-04', 24], ['2026-11-12', -24]]);
/* These draw from the date itself, so every move shows. */
export const DaySlidesWithTheDate: Story = movesStory('day', [['2026-11-13', 24], ['2026-11-12', -24]]);
export const ThreeDaysSlideWithTheDate: Story = movesStory('days', [['2026-11-13', 24], ['2026-11-12', -24]]);
export const ListSlidesWithTheDate: Story = movesStory('list', [['2026-11-13', 24], ['2026-11-12', -24]]);

/* #407: the first layout can change what a week is drawn as (the whole week on a window-sized first guess, three days
   once a narrow container is measured). Nobody asked for another view, so it starts no transition. */
export const NoFadeWhenLayoutSettles: Story = {
  tags: ['!autodocs'],
  args: {sidebar: false, defaultView: 'week'},
  decorators: framed(400),
  globals: {motion: 'full'},
  beforeEach: holdTransitions,
  play: async ({canvas, canvasElement}) => {
    /* A window wide enough for a week, or there is no change to settle. */
    await expect(window.innerWidth).toBeGreaterThanOrEqual(600);
    const threeDays = await canvas.findByRole('radio', {name: /days/i});
    /* Checked means the container was measured: the radio itself is there at any width. */
    await waitFor(() => expect(threeDays).toBeChecked());
    await pause(300);
    await expect(transitions).toBe(0);
    await expect(await viewOpacity(canvasElement)).toBe('1');
  },
};

/* #407: `days` is not listed, so the window-sized first guess draws the first listed view (month) and the narrow layout
   then draws three days, standing for the listed week. The layout asked for that, so it starts no transition either. */
export const NoFadeWhenLayoutSwapsTheView: Story = {
  tags: ['!autodocs'],
  args: {sidebar: false, views: ['month', 'week'], defaultView: 'days'},
  decorators: framed(400),
  globals: {motion: 'full'},
  beforeEach: holdTransitions,
  play: async ({canvas, canvasElement}) => {
    /* A window wide enough to draw the month first, or there is no swap. */
    await expect(window.innerWidth).toBeGreaterThanOrEqual(600);
    const threeDays = await canvas.findByRole('radio', {name: /days/i});
    await waitFor(() => expect(threeDays).toBeChecked());
    await pause(300);
    await expect(transitions).toBe(0);
    await expect(await viewOpacity(canvasElement)).toBe('1');
    /* A view someone picks still fades. */
    await userEvent.click(canvas.getByRole('radio', {name: /month/i}));
    await waitFor(() => expect(transitions).toBe(1));
    release();
    await waitFor(async () => expect(await viewOpacity(canvasElement)).toBe('1'));
  },
};

/* ── #396: actions per event ──────────────────────────────────────────────────────────────────── */
const eventActions = () => [{name: 'reschedule', label: 'Reschedule'}, {name: 'delete', label: 'Archive'}, {name: 'cancel', label: 'Cancel booking', disabled: true}];
const eventNamed = (root: HTMLElement, title: string) => waitFor(() => {
  const found = [...root.querySelectorAll<HTMLElement>('[role="button"][aria-label]')].find((n) => (n.getAttribute('aria-label') ?? '').includes(title));
  expect(found).toBeTruthy();
  return found as HTMLElement;
}, {timeout: 5000});
const rightClick = (el: HTMLElement) => el.dispatchEvent(new MouseEvent('contextmenu', {bubbles: true, cancelable: true}));

/** Opens the menu on one event by keyboard and checks every way out of it. */
const actionsPlay = (title: string): Story['play'] => async ({canvasElement, args}) => {
  const c = within(canvasElement);
  const onAction = args.onEventAction as ReturnType<typeof fn>;
  const onClick = args.onEventClick as ReturnType<typeof fn>;
  const event = await eventNamed(canvasElement, title);
  event.focus();
  await expect(event).toHaveFocus();

  /* discoverable: said to a screen reader and shown to a sighted keyboard user */
  await expect(event).toHaveAttribute('aria-keyshortcuts', 'Shift+F10');
  await expect(document.getElementById(event.getAttribute('aria-describedby') ?? '')?.textContent).toMatch(/Shift\+F10/);
  /* shown to a sighted keyboard user while the event has keyboard focus, gone once focus leaves or the menu opens */
  event.blur();
  await waitFor(() => expect(c.queryByTestId('event-actions-hint')).toBeNull());
  await userEvent.keyboard('{Shift}');
  event.focus();
  await expect(await c.findByTestId('event-actions-hint')).toHaveTextContent('Shift+F10');
  await userEvent.keyboard('{Shift>}{F10}{/Shift}');
  let menu = await c.findByRole('menu');
  await waitFor(() => expect(c.queryByTestId('event-actions-hint')).toBeNull());
  /* the browser's own context menu stays shut inside this one (Windows fires it on keyup of the Menu key) */
  const item = within(menu).getByRole('menuitem', {name: 'Reschedule'});
  await expect(item.dispatchEvent(new MouseEvent('contextmenu', {bubbles: true, cancelable: true}))).toBe(false);
  await expect(menu.closest('[role="button"], button')).toBeNull();
  await expect(within(menu).getAllByRole('menuitem').map((n) => n.textContent)).toEqual(['Reschedule', 'Archive', 'Cancel booking']);
  await waitFor(() => expect(within(menu).getByRole('menuitem', {name: 'Reschedule'})).toHaveFocus());

  /* calendar shortcuts stay quiet while the menu has focus, and Escape returns to the event */
  await userEvent.keyboard('c');
  await expect(c.queryByRole('dialog')).toBeNull();
  await userEvent.keyboard('{Escape}');
  await waitFor(() => expect(c.queryByRole('menu')).toBeNull());
  await waitFor(() => expect(event).toHaveFocus());

  /* a disabled action does nothing; an enabled one reports the consumer's own name once */
  await userEvent.keyboard('{ContextMenu}');
  menu = await c.findByRole('menu');
  within(menu).getByRole('menuitem', {name: 'Cancel booking'}).click();
  await expect(onAction).not.toHaveBeenCalled();
  await waitFor(() => expect(within(menu).getByRole('menuitem', {name: 'Reschedule'})).toHaveFocus());
  await userEvent.keyboard('{ArrowDown}{Enter}');
  await waitFor(() => expect(onAction).toHaveBeenCalledTimes(1));
  await expect(onAction.mock.calls[0]?.[1]).toBe('delete');
  await expect(onAction.mock.calls[0]?.[0]).toHaveProperty('key');
  await waitFor(() => expect(c.queryByRole('menu')).toBeNull());
  await waitFor(() => expect(event).toHaveFocus());
  await expect(onClick).not.toHaveBeenCalled();

  /* Tab and a press outside close it too; a right click opens it */
  rightClick(event);
  await c.findByRole('menu');
  await userEvent.tab();
  await waitFor(() => expect(c.queryByRole('menu')).toBeNull());
  await waitFor(() => expect(event).toHaveFocus());
  rightClick(event);
  await c.findByRole('menu');
  await userEvent.click(c.getByTestId('event-menu-dismiss'));
  await waitFor(() => expect(c.queryByRole('menu')).toBeNull());
  await waitFor(() => expect(event).toHaveFocus());
  /* a press outside the calendar closes it as well, and focus stays where the press put it */
  const outside = document.body.appendChild(Object.assign(document.createElement('button'), {textContent: 'Outside'}));
  rightClick(event);
  await c.findByRole('menu');
  await userEvent.click(outside);
  await waitFor(() => expect(c.queryByRole('menu')).toBeNull());
  await expect(outside).toHaveFocus();
  outside.remove();
  event.focus();

  /* Enter still opens the event, and only the event */
  await userEvent.keyboard('{Enter}');
  await waitFor(() => expect(onClick).toHaveBeenCalledTimes(1));
  await expect(c.queryByRole('menu')).toBeNull();
};
const actionArgs = () => ({eventActions, onEventAction: fn(), onEventClick: fn(), showEventDetails: false});

/** Shift+F10, the Menu key or a right click on an event opens its actions; a screen reader on a device gets them as custom actions. */
export const EventActions: Story = {args: actionArgs(), play: actionsPlay('Launch call')};
export const EventActionsReadOnly: Story = {args: {...actionArgs(), readOnly: true}, play: actionsPlay('Launch call')};
export const EventActionsAllDay: Story = {args: {...actionArgs(), defaultDate: '2026-11-16'}, play: actionsPlay('Company offsite')};
export const EventActionsAgenda: Story = {args: {...actionArgs(), defaultView: 'list'}, play: actionsPlay('Launch call')};
export const EventActionsTimeline: Story = {args: {...actionArgs(), ...roomArgs}, play: actionsPlay('Launch call')};
export const EventActionsMonth: Story = {
  /* tall enough for a week row to fit one chip beside the FAB's inset */
  args: {...actionArgs(), defaultView: 'month', height: 800},
  play: async (context) => {
    /* a month chip is a tab stop when it has actions, so the keyboard can reach it */
    const chip = await eventNamed(context.canvasElement, 'Launch call');
    await expect(chip.tabIndex).toBe(0);
    await actionsPlay('Launch call')?.(context);
  },
};
export const EventActionsAllDisabled: Story = {
  args: {...actionArgs(), eventActions: () => [{name: 'a', label: 'Reschedule', disabled: true}]},
  play: async ({canvasElement, args}) => {
    const c = within(canvasElement);
    const event = await eventNamed(canvasElement, 'Launch call');
    event.focus();
    await userEvent.keyboard('{Shift>}{F10}{/Shift}');
    const menu = await c.findByRole('menu');
    await waitFor(() => expect(menu.contains(document.activeElement)).toBe(true));
    await userEvent.keyboard('{Enter}');
    await expect(args.onEventAction).not.toHaveBeenCalled();
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(event).toHaveFocus());
  },
};
/** The first action disabled: focus lands on the first one that works. */
export const EventActionsFirstDisabled: Story = {
  args: {...actionArgs(), eventActions: () => [{name: 'a', label: 'Reschedule', disabled: true}, {name: 'b', label: 'Share'}]},
  play: async ({canvasElement}) => {
    const c = within(canvasElement);
    (await eventNamed(canvasElement, 'Launch call')).focus();
    await userEvent.keyboard('{Shift>}{F10}{/Shift}');
    const menu = await c.findByRole('menu');
    await waitFor(() => expect(within(menu).getByRole('menuitem', {name: 'Share'})).toHaveFocus());
  },
};
/** An action that moves the event: focus follows it to where it was drawn again. */
export const EventActionsMovesEvent: Story = {
  args: {events, showEventDetails: false},
  render: (args) => {
    const [list, setList] = React.useState(args.events ?? []);
    React.useEffect(() => { setList(args.events ?? []); }, [args.events]);
    return <Calendar {...args} events={list} eventActions={() => [{name: 'next', label: 'Move to Friday'}]}
      onEventAction={(o) => setList((all) => all.map((e) => (e.id === o.id ? {...e, start: '2026-11-13T16:00:00', end: '2026-11-13T17:00:00'} : e)))} />;
  },
  play: async ({canvasElement}) => {
    const c = within(canvasElement);
    (await eventNamed(canvasElement, 'Launch call')).focus();
    await userEvent.keyboard('{Shift>}{F10}{/Shift}');
    await c.findByRole('menu');
    await userEvent.keyboard('{Enter}');
    await waitFor(() => {
      expect(document.activeElement?.getAttribute('aria-label')).toMatch(/Launch call.*November 13/);
    });
  },
};

/* The events change under an open menu, from outside the calendar (a sync, another person). */
let changeEvents: (next: (all: CalendarEvent[]) => CalendarEvent[]) => void = () => {};
const Synced: Story['render'] = (args) => {
  const [list, setList] = React.useState(args.events ?? []);
  React.useEffect(() => { setList(args.events ?? []); }, [args.events]);
  changeEvents = setList;
  return <Calendar {...args} events={list} />;
};
const openOnLaunch = async (root: HTMLElement) => {
  (await eventNamed(root, 'Launch call')).focus();
  await userEvent.keyboard('{Shift>}{F10}{/Shift}');
  await within(root).findByRole('menu');
};
/** An action reports the event as it is when the action runs, not as it was when the menu opened. */
export const EventActionsEventChanges: Story = {
  args: actionArgs(),
  render: Synced,
  play: async ({canvasElement, args}) => {
    await openOnLaunch(canvasElement);
    changeEvents((all) => all.map((e) => (e.id === 'launch' ? {...e, title: 'Launch party'} : e)));
    await eventNamed(canvasElement, 'Launch party');
    await userEvent.keyboard('{Enter}');
    await waitFor(() => expect(args.onEventAction).toHaveBeenCalledTimes(1));
    await expect((args.onEventAction as ReturnType<typeof fn>).mock.calls[0]?.[0]).toHaveProperty('title', 'Launch party');
  },
};
/** The event is removed: its menu closes and focus goes to Today. */
export const EventActionsEventRemoved: Story = {
  args: actionArgs(),
  render: Synced,
  play: async ({canvasElement, args}) => {
    await openOnLaunch(canvasElement);
    changeEvents((all) => all.filter((e) => e.id !== 'launch'));
    await waitFor(() => expect(within(canvasElement).queryByRole('menu')).toBeNull());
    await waitFor(() => expect(document.activeElement?.getAttribute('aria-label')).toMatch(/^Today/));
    await expect(args.onEventAction).not.toHaveBeenCalled();
  },
};
/* the actions a sync may change under the open menu */
let syncedActions = ['move', 'call'];
/** The action holding focus is removed and the event keeps another: focus stays in the menu and Escape still closes it. */
export const EventActionsFocusedActionRemoved: Story = {
  args: {...actionArgs(), eventActions: () => syncedActions.map((name) => ({name, label: `Do ${name}`}))},
  render: Synced,
  beforeEach: () => { syncedActions = ['move', 'call']; },
  play: async ({canvasElement}) => {
    const c = within(canvasElement);
    await openOnLaunch(canvasElement);
    await waitFor(() => expect(c.getByRole('menuitem', {name: 'Do move'})).toHaveFocus());
    syncedActions = ['call'];
    changeEvents((all) => [...all]);
    await waitFor(() => expect(c.queryByRole('menuitem', {name: 'Do move'})).toBeNull());
    await waitFor(() => expect(c.getByRole('menuitem', {name: 'Do call'})).toHaveFocus());
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(c.queryByRole('menu')).toBeNull());
    await waitFor(() => expect(focusedName()).toMatch(/^Launch call/));
  },
};
/** Every action is removed: the menu closes and focus goes back to the event. */
export const EventActionsAllRemoved: Story = {
  args: {...actionArgs(), eventActions: () => syncedActions.map((name) => ({name, label: `Do ${name}`}))},
  render: Synced,
  beforeEach: () => { syncedActions = ['move']; },
  play: async ({canvasElement}) => {
    const c = within(canvasElement);
    await openOnLaunch(canvasElement);
    await waitFor(() => expect(c.getByRole('menuitem', {name: 'Do move'})).toHaveFocus());
    syncedActions = [];
    changeEvents((all) => [...all]);
    await waitFor(() => expect(c.queryByRole('menu')).toBeNull());
    await waitFor(() => expect(focusedName()).toMatch(/^Launch call/));
  },
};
/** Labels that wrap make the menu taller than its rows: it is placed by its drawn height and stays in the calendar. */
export const EventActionsLongLabels: Story = {
  args: {
    ...actionArgs(), defaultView: 'day',
    eventActions: () => ['one', 'two', 'three'].map((name) => ({name, label: `Reschedule booking ${name} with the whole team and tell every guest by email`})),
  },
  decorators: [(Frame: React.ComponentType) => <View style={{width: 320} as never}><Frame /></View>],
  play: async ({canvasElement}) => {
    const c = within(canvasElement);
    await pause(400);
    await openOnLaunch(canvasElement);
    const layer = () => (canvasElement.querySelector('[data-event-menu]') as HTMLElement).parentElement as HTMLElement;
    const root = layer().parentElement as HTMLElement;
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(c.queryByRole('menu')).toBeNull());
    const event = await eventNamed(canvasElement, 'Launch call');
    /* room below for three 48dp rows, not for three wrapped ones */
    let scroller = event.parentElement as HTMLElement;
    while (scroller.scrollHeight <= scroller.clientHeight || getComputedStyle(scroller).overflowY === 'hidden') scroller = scroller.parentElement as HTMLElement;
    scroller.scrollTop += event.getBoundingClientRect().bottom - (root.getBoundingClientRect().bottom - 170);
    rightClick(event);
    await c.findByRole('menu');
    await pause(500);
    const menu = c.getByRole('menu').getBoundingClientRect();
    await expect(menu.height).toBeGreaterThan(170);
    await expect(menu.bottom).toBeLessThanOrEqual(root.getBoundingClientRect().bottom + 0.5);
    await expect(root.scrollTop).toBe(0);
  },
};

/* November 10, not today: a key that also pressed Today, or the list's first row, would show */
const dayTen = (root: HTMLElement) => [...root.querySelectorAll<HTMLElement>('[role="button"][aria-label*="Tuesday, November 10, 2026, "]')].pop();
/* a month day opened by a key that is still held when the focus has moved */
const heldDayKey = (key: string, views?: ('month' | 'list')[]): Story => ({
  args: {defaultView: 'month', ...(views ? {views} : {}), events: [{...at('h1', 'Held', '10:00:00', '11:00:00'), start: '2026-11-10T10:00:00', end: '2026-11-10T11:00:00'}], onViewChange: fn(), onDateChange: fn(), onEventClick: fn()},
  decorators: [expandedFrame],
  play: async ({canvasElement, args}) => {
    const user = userEvent.setup();
    await pause(400);
    const cell = await waitFor(() => { const c = dayTen(canvasElement); expect(c).toBeTruthy(); return c!; }, {timeout: 5000});
    cell.focus();
    /* two keydowns of one held key: the second is a repeat, and lands where the focus went */
    await user.keyboard(`{${key}>2/}`);
    await waitFor(() => expect(focusedName()).toMatch(views ? /Held, Tuesday, November 10/ : /^Today/));
    await pause(200);
    await expect(args.onDateChange).toHaveBeenLastCalledWith('2026-11-10');
    await expect(args.onEventClick).not.toHaveBeenCalled();
  },
});
/** A held Enter does not go on to press Today. */
export const HeldEnterOnAMonthDay: Story = heldDayKey('Enter');
/** Nor the first row of the list. */
export const HeldEnterInTheList: Story = heldDayKey('Enter', ['month', 'list']);

let renderAgain = () => {};
/** An app that keeps its view and date: a later render must not take the focus. */
export const KeptViewLeavesFocusAlone: Story = {
  args: {view: 'month', date: '2026-11-10'},
  decorators: [expandedFrame],
  render: (args) => {
    const [, setRenders] = React.useState(0);
    renderAgain = () => setRenders((n) => n + 1);
    return <Calendar {...args} />;
  },
  play: async ({canvasElement}) => {
    await pause(400);
    await pressByKey(() => dayTen(canvasElement)!);
    await pause(200);
    (document.activeElement as HTMLElement).blur();
    renderAgain();
    await pause(300);
    await expect(document.activeElement).toBe(document.body);
  },
};

/** A pointer press in a month lower than the toolbar leaves the page where it is. */
export const DayPressDoesNotScrollThePage: Story = {
  args: {defaultView: 'month', height: 640},
  decorators: [(Frame: React.ComponentType) => <View style={{width: 900, paddingBottom: 1500} as never}><Frame /></View>],
  play: async ({canvasElement}) => {
    await pause(400);
    const cell = await waitFor(() => { const c = dayTen(canvasElement); expect(c).toBeTruthy(); return c!; }, {timeout: 5000});
    cell.scrollIntoView({block: 'start'});
    const y = window.scrollY;
    await expect(y).toBeGreaterThan(0);
    await userEvent.click(cell);
    await waitFor(() => expect(focusedName()).toMatch(/^Today/));
    await expect(window.scrollY).toBe(y);
    window.scrollTo(0, 0);
  },
};
/* the frame of a month lower than the toolbar, in a page that scrolls */
const scrolledMonth = async (canvasElement: HTMLElement) => {
  await pause(400);
  const cell = await waitFor(() => { const c = dayTen(canvasElement); expect(c).toBeTruthy(); return c!; }, {timeout: 5000});
  cell.scrollIntoView({block: 'start'});
  await expect(window.scrollY).toBeGreaterThan(0);
  return cell;
};
/** A key press in that month brings the place focus goes to into view. */
export const DayKeyPressScrollsToFocus: Story = {
  args: DayPressDoesNotScrollThePage.args!,
  decorators: DayPressDoesNotScrollThePage.decorators!,
  play: async ({canvasElement}) => {
    const cell = await scrolledMonth(canvasElement);
    cell.focus({preventScroll: true});
    await userEvent.keyboard('{Enter}');
    await waitFor(() => expect(focusedName()).toMatch(/^Today/));
    await waitFor(() => expect((document.activeElement as HTMLElement).getBoundingClientRect().top).toBeGreaterThanOrEqual(-0.5));
    window.scrollTo(0, 0);
  },
};
/** The same where the day opens the list: only the page and the list move, not the clipped calendar around them. */
export const DayKeyPressScrollsToTheList: Story = {
  args: {...DayKeyPressScrollsToFocus.args, views: ['month', 'list'], events: [{...at('h1', 'Held', '10:00:00', '11:00:00'), start: '2026-11-10T10:00:00', end: '2026-11-10T11:00:00'}]},
  decorators: DayPressDoesNotScrollThePage.decorators!,
  play: async ({canvasElement}) => {
    const cell = await scrolledMonth(canvasElement);
    cell.focus({preventScroll: true});
    await userEvent.keyboard('{Enter}');
    await waitFor(() => expect(focusedName()).toMatch(/Held, Tuesday, November 10/));
    await pause(600);
    const row = document.activeElement as HTMLElement;
    await expect(row.getBoundingClientRect().top).toBeGreaterThanOrEqual(-0.5);
    for (let up = row.parentElement; up && canvasElement.contains(up); up = up.parentElement) {
      await expect(up.scrollLeft).toBe(0);
    }
    window.scrollTo(0, 0);
  },
};
/** The last input decides: a key typed earlier does not make a later pointer press scroll. */
export const DayPressAfterAKeyDoesNotScroll: Story = {
  args: DayPressDoesNotScrollThePage.args!,
  decorators: DayPressDoesNotScrollThePage.decorators!,
  play: async ({canvasElement}) => {
    const cell = await scrolledMonth(canvasElement);
    cell.focus({preventScroll: true});
    await userEvent.keyboard('{Shift}');
    const y = window.scrollY;
    await userEvent.click(cell);
    await waitFor(() => expect(focusedName()).toMatch(/^Today/));
    await expect(window.scrollY).toBe(y);
    window.scrollTo(0, 0);
  },
};

/* ── #450: actions of the events a month day folds into "+N" ──────────────────────────────────── */
/* only the bookings have actions, so what is asserted is what "+N" holds */
const bookingActions = (o: {title?: string}) => (o.title?.startsWith('Booking') ? [{name: 'reschedule', label: 'Reschedule'}, {name: 'cancel', label: 'Cancel booking', disabled: true}] : []);
const foldedArgs = () => ({defaultView: 'month' as const, views: ['month' as const], events: foldedDay, height: 800, eventActions: bookingActions, onEventAction: fn(), onDateChange: fn()});
/* the month cell of November 12: its name goes on after the date, unlike the Today button */
const dayTwelve = (root: HTMLElement) => waitFor(() => {
  const cell = [...root.querySelectorAll<HTMLElement>('[role="button"][aria-label*="Thursday, November 12, 2026, "]')].find((b) => /\bmore\b/.test(b.getAttribute('aria-label') ?? ''));
  expect(cell).toBeTruthy();
  return cell as HTMLElement;
}, {timeout: 5000});
const openFolded = async (root: HTMLElement) => {
  const cell = await dayTwelve(root);
  await waitFor(() => expect(cell).toHaveAttribute('aria-keyshortcuts', 'Shift+F10'));
  cell.focus();
  await userEvent.keyboard('{Shift>}{F10}{/Shift}');
  return {cell, menu: await within(root).findByRole('menu')};
};
/** In a month-only calendar, Shift+F10 or a right click on a day with "+N" opens the folded events' actions, one group per event. */
export const MonthFoldedActions: Story = {
  args: foldedArgs(),
  play: async ({canvasElement, args}) => {
    const c = within(canvasElement);
    const onAction = args.onEventAction as ReturnType<typeof fn>;
    await pause(400);
    const cell = await dayTwelve(canvasElement);
    cell.focus();
    await expect(document.getElementById(cell.getAttribute('aria-describedby') ?? '')?.textContent).toMatch(/Shift\+F10/);
    let {menu} = await openFolded(canvasElement);
    const groups = within(menu).getAllByRole('group');
    await expect(groups.length).toBeGreaterThan(1);
    for (const g of groups) await expect(g.getAttribute('aria-label')).toMatch(/^Booking \d, /);
    await expect(within(menu).queryByRole('group', {name: /Launch call/})).toBeNull();
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(c.queryByRole('menu')).toBeNull());
    await waitFor(() => expect(cell).toHaveFocus());

    ({menu} = await openFolded(canvasElement));
    const second = within(menu).getAllByRole('group')[1] as HTMLElement;
    const title = second.getAttribute('aria-label')?.split(',')[0];
    within(second).getByRole('menuitem', {name: 'Cancel booking'}).click();
    await expect(onAction).not.toHaveBeenCalled();
    within(second).getByRole('menuitem', {name: 'Reschedule'}).click();
    await waitFor(() => expect(onAction).toHaveBeenCalledTimes(1));
    await expect(onAction.mock.calls[0]?.[0]).toHaveProperty('title', title);
    await expect(onAction.mock.calls[0]?.[1]).toBe('reschedule');
    await waitFor(() => expect(c.queryByRole('menu')).toBeNull());
    await waitFor(() => expect(cell).toHaveFocus());

    rightClick(cell);
    await c.findByRole('menu');
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(c.queryByRole('menu')).toBeNull());
    /* the press on the day still does what it did */
    await expect(args.onDateChange).not.toHaveBeenCalled();
    cell.focus();
    await userEvent.keyboard('{Enter}');
    await waitFor(() => expect(args.onDateChange).toHaveBeenLastCalledWith('2026-11-12'));
    await expect(c.queryByRole('menu')).toBeNull();
  },
};
/** No actions, no shortcut: the day is as it was. */
export const MonthFoldedWithoutActions: Story = {
  args: {...foldedArgs(), eventActions: () => []},
  play: async ({canvasElement}) => {
    await pause(400);
    const cell = await dayTwelve(canvasElement);
    await expect(cell).not.toHaveAttribute('aria-keyshortcuts');
    cell.focus();
    await userEvent.keyboard('{Shift>}{F10}{/Shift}');
    rightClick(cell);
    await pause(200);
    await expect(within(canvasElement).queryByRole('menu')).toBeNull();
  },
};
/** A folded event removed under the open menu leaves it; with none left, the menu closes. */
export const MonthFoldedEventsRemoved: Story = {
  args: foldedArgs(),
  render: Synced,
  play: async ({canvasElement}) => {
    await pause(400);
    const {cell, menu} = await openFolded(canvasElement);
    const count = within(menu).getAllByRole('group').length;
    const last = within(menu).getAllByRole('group')[count - 1]?.getAttribute('aria-label')?.split(',')[0];
    changeEvents((all) => all.filter((e) => e.title !== last));
    await waitFor(() => expect(within(menu).getAllByRole('group')).toHaveLength(count - 1));
    changeEvents((all) => all.filter((e) => !e.title?.startsWith('Booking')));
    await waitFor(() => expect(within(canvasElement).queryByRole('menu')).toBeNull());
    await waitFor(() => expect(cell).toHaveFocus());
  },
};
/** Many folded events: the menu scrolls instead of leaving the calendar. */
export const MonthFoldedManyActions: Story = {
  args: {...foldedArgs(), events: Array.from({length: 30}, (_, i) => ({...(foldedDay[foldedDay.length - 1] as CalendarEvent), id: `m${i}`, title: `Booking ${i + 1}`}))},
  play: async ({canvasElement}) => {
    await pause(400);
    const {menu} = await openFolded(canvasElement);
    await pause(400);
    const root = canvasElement.querySelector('[data-event-menu]')?.parentElement as HTMLElement;
    await expect(root.querySelector('[data-event-menu]')!.getBoundingClientRect().bottom).toBeLessThanOrEqual(root.getBoundingClientRect().bottom + 0.5);
    for (let i = 0; i < 20; i++) await userEvent.keyboard('{ArrowDown}');
    const at = document.activeElement as HTMLElement;
    await expect(menu.contains(at)).toBe(true);
    await expect(at.getBoundingClientRect().bottom).toBeLessThanOrEqual(root.getBoundingClientRect().bottom + 0.5);
  },
};
/* an app's own `dayView` names every day press it has not named otherwise (#451 N1) */
const jumpTo = {strings: {dayView: (d: string) => `Jump to ${d}`}};
export const MoreInListKeepsOwnDayName: Story = moreNamed({views: ['week', 'list'], ...jumpTo}, /^\+\d+ more, Jump to Thursday, November 12, 2026$/);
export const MoreDateOnlyKeepsOwnDayName: Story = moreNamed({views: ['week'], ...jumpTo}, /^\+\d+ more, Jump to Thursday, November 12, 2026$/);

/* ── #455 review: keyboard inside the folded menu ─────────────────────────────────────────────── */
/** Space chooses an item, once, and neither presses the day nor leaves the menu open. */
export const MonthFoldedSpaceChooses: Story = {
  args: foldedArgs(),
  play: async ({canvasElement, args}) => {
    await pause(400);
    const {cell, menu} = await openFolded(canvasElement);
    await waitFor(() => expect(menu.contains(document.activeElement)).toBe(true));
    await userEvent.keyboard(' ');
    await waitFor(() => expect(args.onEventAction).toHaveBeenCalledTimes(1));
    await waitFor(() => expect(within(canvasElement).queryByRole('menu')).toBeNull());
    await waitFor(() => expect(cell).toHaveFocus());
    await pause(200);
    await expect(args.onEventAction).toHaveBeenCalledTimes(1);
    await expect(args.onDateChange).not.toHaveBeenCalled();
  },
};
const manyBookings: CalendarEvent[] = Array.from({length: 20}, (_, i) => ({...(foldedDay[foldedDay.length - 1] as CalendarEvent), id: `m${i}`, title: `Booking ${i + 1}`}));
/** The first enabled item is far down: it is on screen when it takes focus. */
export const MonthFoldedFirstEnabledBelowTheFold: Story = {
  args: {...foldedArgs(), events: manyBookings, eventActions: (o) => [{name: 'reschedule', label: 'Reschedule', disabled: Number(o.title?.split(' ')[1]) <= 14}]},
  play: async ({canvasElement}) => {
    await pause(400);
    const {menu} = await openFolded(canvasElement);
    await waitFor(() => expect(menu.contains(document.activeElement)).toBe(true));
    await pause(500);
    const item = (document.activeElement as HTMLElement).getBoundingClientRect();
    const view = (canvasElement.querySelector('[data-event-menu]') as HTMLElement).getBoundingClientRect();
    await expect(item.top).toBeGreaterThanOrEqual(view.top - 0.5);
    await expect(item.bottom).toBeLessThanOrEqual(view.bottom + 0.5);
  },
};
/** The event holding focus is removed: focus stays in the menu and Escape still closes it. */
export const MonthFoldedFocusedEventRemoved: Story = {
  args: foldedArgs(),
  render: Synced,
  play: async ({canvasElement}) => {
    await pause(400);
    const {cell, menu} = await openFolded(canvasElement);
    await waitFor(() => expect(menu.contains(document.activeElement)).toBe(true));
    const title = document.activeElement?.closest('[role="group"]')?.getAttribute('aria-label')?.split(',')[0];
    changeEvents((all) => all.filter((e) => e.title !== title));
    await waitFor(() => expect(within(menu).queryByRole('group', {name: new RegExp(`^${title},`)})).toBeNull());
    await waitFor(() => expect(menu.contains(document.activeElement)).toBe(true));
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(within(canvasElement).queryByRole('menu')).toBeNull());
    await waitFor(() => expect(cell).toHaveFocus());
  },
};
/** The action holding focus is removed and its event keeps another: focus stays in the menu and Escape still closes it. */
export const MonthFoldedFocusedActionRemoved: Story = {
  args: {...foldedArgs(), eventActions: (o) => (o.title === 'Booking 8' ? syncedActions.map((name) => ({name, label: `Do ${name}`})) : [])},
  render: Synced,
  beforeEach: () => { syncedActions = ['move', 'call']; },
  play: async ({canvasElement}) => {
    await pause(400);
    const {cell, menu} = await openFolded(canvasElement);
    await waitFor(() => expect(document.activeElement).toBe(within(menu).getByRole('menuitem', {name: 'Do move'})));
    syncedActions = ['call'];
    changeEvents((all) => [...all]);
    await waitFor(() => expect(within(menu).queryByRole('menuitem', {name: 'Do move'})).toBeNull());
    await waitFor(() => expect(menu.contains(document.activeElement)).toBe(true));
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(within(canvasElement).queryByRole('menu')).toBeNull());
    await waitFor(() => expect(cell).toHaveFocus());
  },
};
/** A click on a group heading keeps focus in the menu, so Escape still closes it. */
export const MonthFoldedHeadingClick: Story = {
  args: foldedArgs(),
  play: async ({canvasElement}) => {
    await pause(400);
    const {cell, menu} = await openFolded(canvasElement);
    await waitFor(() => expect(menu.contains(document.activeElement)).toBe(true));
    const group = within(menu).getAllByRole('group')[0] as HTMLElement;
    await userEvent.click(group.firstElementChild as HTMLElement);
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(within(canvasElement).queryByRole('menu')).toBeNull());
    await waitFor(() => expect(cell).toHaveFocus());
  },
};
/** A Space still held when focus is back on the day does not press it. */
export const MonthFoldedHeldSpace: Story = {
  args: foldedArgs(),
  play: async ({canvasElement, args}) => {
    const user = userEvent.setup({delay: 80});
    await pause(400);
    const {menu} = await openFolded(canvasElement);
    await waitFor(() => expect(menu.contains(document.activeElement)).toBe(true));
    await user.keyboard('{ >5/}');
    await pause(200);
    await expect(args.onEventAction).toHaveBeenCalledTimes(1);
    await expect(args.onDateChange).not.toHaveBeenCalled();
  },
};
/** The same with Enter. */
export const MonthFoldedHeldEnter: Story = {
  args: foldedArgs(),
  play: async ({canvasElement, args}) => {
    const user = userEvent.setup({delay: 80});
    await pause(400);
    const {menu} = await openFolded(canvasElement);
    await waitFor(() => expect(menu.contains(document.activeElement)).toBe(true));
    await user.keyboard('{Enter>5/}');
    await pause(200);
    await expect(args.onEventAction).toHaveBeenCalledTimes(1);
    await expect(args.onDateChange).not.toHaveBeenCalled();
  },
};

/* ── #450: the "+N" chips of the time grid, where the press opens no other view ────────────────── */
const weekFoldedArgs = () => ({views: ['week' as const], events: foldedDay, height: 800, eventActions: bookingActions, onEventAction: fn(), onDateChange: fn(), onViewChange: fn()});
const moreChip = (root: HTMLElement) => waitFor(() => buttonLabelled(root, (l) => l.startsWith('+')), {timeout: 5000});
const openChip = async (root: HTMLElement) => {
  const chip = await moreChip(root);
  await waitFor(() => expect(chip).toHaveAttribute('aria-keyshortcuts', 'Shift+F10'));
  chip.focus();
  await userEvent.keyboard('{Shift>}{F10}{/Shift}');
  return {chip, menu: await within(root).findByRole('menu')};
};
/** In a week-only calendar, Shift+F10 or a right click on a "+N" opens the folded events' actions. The press still only moves the date. */
export const WeekFoldedActions: Story = {
  args: weekFoldedArgs(),
  decorators: [narrowFrame],
  play: async ({canvasElement, args}) => {
    const c = within(canvasElement);
    const onAction = args.onEventAction as ReturnType<typeof fn>;
    await pause(400);
    const {chip, menu} = await openChip(canvasElement);
    await expect(document.getElementById(chip.getAttribute('aria-describedby') ?? '')?.textContent).toMatch(/Shift\+F10/);
    const groups = within(menu).getAllByRole('group');
    const hidden = Number(chip.getAttribute('aria-label')?.match(/^\+(\d+)/)?.[1]);
    await expect(groups.length).toBeGreaterThan(1);
    await expect(groups.length).toBeLessThanOrEqual(hidden);
    const title = groups[0]?.getAttribute('aria-label')?.split(',')[0];
    within(groups[0] as HTMLElement).getByRole('menuitem', {name: 'Reschedule'}).click();
    await waitFor(() => expect(onAction).toHaveBeenCalledTimes(1));
    await expect(onAction.mock.calls[0]?.[0]).toHaveProperty('title', title);
    await waitFor(() => expect(c.queryByRole('menu')).toBeNull());
    await waitFor(() => expect(chip).toHaveFocus());
    rightClick(chip);
    await c.findByRole('menu');
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(c.queryByRole('menu')).toBeNull());
    await expect(args.onDateChange).not.toHaveBeenCalled();
    chip.click();
    await waitFor(() => expect(args.onDateChange).toHaveBeenLastCalledWith('2026-11-12'));
    await expect(args.onViewChange).not.toHaveBeenCalled();
    await expect(c.queryByRole('menu')).toBeNull();
  },
};
const noShortcut = (args: NonNullable<Story['args']>): Story => ({
  args: {...weekFoldedArgs(), ...args},
  decorators: [narrowFrame],
  play: async ({canvasElement}) => {
    await pause(400);
    const chip = await moreChip(canvasElement);
    await expect(chip).not.toHaveAttribute('aria-keyshortcuts');
    rightClick(chip);
    await pause(200);
    await expect(within(canvasElement).queryByRole('menu')).toBeNull();
  },
});
/** No actions, no shortcut: the chip is as it was. */
export const WeekFoldedWithoutActions: Story = noShortcut({eventActions: () => []});
/** Where the press opens the list, the events are reached there and the chip gets no menu. */
export const WeekFoldedWithList: Story = noShortcut({views: ['week', 'list']});
/** The folded events are removed under the open menu: it closes, and with the chip gone focus goes to Today. */
export const WeekFoldedEventsRemoved: Story = {
  args: weekFoldedArgs(),
  decorators: [narrowFrame],
  render: Synced,
  play: async ({canvasElement}) => {
    await pause(400);
    const {chip} = await openChip(canvasElement);
    changeEvents((all) => all.filter((e) => !e.title?.startsWith('Booking')));
    await waitFor(() => expect(within(canvasElement).queryByRole('menu')).toBeNull());
    await expect(chip.isConnected).toBe(false);
    await waitFor(() => expect(document.activeElement).toBe(buttonLabelled(canvasElement, (l) => l.startsWith('Today, '))));
  },
};
/** A sync leaves one event of the "+N": the chip goes, the menu stays, and closing it moves focus to Today. */
export const WeekFoldedChipRemoved: Story = {
  args: weekFoldedArgs(),
  decorators: [narrowFrame],
  render: Synced,
  play: async ({canvasElement}) => {
    await pause(400);
    const {chip, menu} = await openChip(canvasElement);
    const keep = within(menu).getAllByRole('group')[0]?.getAttribute('aria-label')?.split(',')[0];
    changeEvents((all) => all.filter((e) => e.title === keep));
    await waitFor(() => expect(chip.isConnected).toBe(false));
    await waitFor(() => expect(within(menu).getAllByRole('group')).toHaveLength(1));
    await waitFor(() => expect(menu.contains(document.activeElement)).toBe(true));
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(within(canvasElement).queryByRole('menu')).toBeNull());
    await waitFor(() => expect(document.activeElement).toBe(buttonLabelled(canvasElement, (l) => l.startsWith('Today, '))));
  },
};

/* ── #488: picking a day in the month view ───────────────────────────────────────────────────── */
const free: Record<string, number> = {'2026-11-12': 4, '2026-11-13': 2, '2026-11-17': 6, '2026-11-19': 1, '2026-12-01': 3};
const closed = (d: string) => (d === '2026-11-18' || d === '2026-11-20' ? 'Fully booked' : [0, 6].includes(new Date(d + 'T12:00:00Z').getUTCDay()));
const describeDay = (d: string) => (closed(d) === 'Fully booked' ? 'Full' : free[d] ? `${free[d]} free` : undefined);

function BookingFrame(args: React.ComponentProps<typeof Calendar>) {
  const [day, setDay] = React.useState(args.selectedDate);
  React.useEffect(() => setDay(args.selectedDate), [args.selectedDate]);
  return <Calendar {...args} {...(day ? {selectedDate: day} : null)} onDaySelect={(d) => { setDay(d); args.onDaySelect?.(d); }} />;
}

const bookingArgs = {
  events: [], views: ['month' as const], defaultView: 'month' as const, selectedDate: '2026-11-13', sidebar: false, fab: false, readOnly: true, searchable: false,
  isDayDisabled: closed, dayDescription: describeDay, onDaySelect: fn(), onDateChange: fn(),
};
/* the Today button names a date too */
const pickCell = (root: HTMLElement, date: string) => buttonLabelled(root, (l) => l.includes(date) && !l.startsWith('Today'));

export const PickADay: Story = {
  args: bookingArgs,
  render: (args) => <BookingFrame {...args} />,
  play: async ({canvasElement, args, userEvent}) => {
    const picked = await waitFor(() => pickCell(canvasElement, 'Friday, November 13'));
    await expect(picked).toHaveAttribute('aria-pressed', 'true');
    await expect(picked.getAttribute('aria-label')).toBe('13, 2 free, Friday, November 13, 2026');

    const day = pickCell(canvasElement, 'Tuesday, November 17');
    await userEvent.click(day);
    await expect(args.onDaySelect).toHaveBeenCalledTimes(1);
    await expect(args.onDaySelect).toHaveBeenLastCalledWith('2026-11-17');
    await expect(args.onDateChange).not.toHaveBeenCalled();
    await expect(day).toHaveAttribute('aria-pressed', 'true');
    await expect(pickCell(canvasElement, 'Friday, November 13')).toHaveAttribute('aria-pressed', 'false');

    /* one pick per key, also when it is held */
    day.focus();
    await userEvent.keyboard('{Enter}');
    await expect(args.onDaySelect).toHaveBeenCalledTimes(2);
    await userEvent.keyboard(' ');
    await expect(args.onDaySelect).toHaveBeenCalledTimes(3);
    await userEvent.keyboard('{Enter>3/}');
    await expect(args.onDaySelect).toHaveBeenCalledTimes(4);

    /* moving between months is not a pick */
    await userEvent.keyboard('{PageDown}');
    await waitFor(() => expect(args.onDateChange).toHaveBeenCalledTimes(1));
    await userEvent.click(within(canvasElement).getByRole('button', {name: 'Previous period'}));
    await expect(args.onDaySelect).toHaveBeenCalledTimes(4);

    /* a pick in the grey days shows that month */
    await userEvent.click(await waitFor(() => pickCell(canvasElement, 'Tuesday, December 1,')));
    await expect(args.onDaySelect).toHaveBeenLastCalledWith('2026-12-01');
    await within(canvasElement).findByRole('heading', {name: 'December 2026'});
  },
};

export const UnavailableDays: Story = {
  args: bookingArgs,
  render: (args) => <BookingFrame {...args} />,
  play: async ({canvasElement, args, userEvent}) => {
    const before = await waitFor(() => pickCell(canvasElement, 'Tuesday, November 17'));
    const full = pickCell(canvasElement, 'Wednesday, November 18');
    await expect(full).toHaveAttribute('aria-disabled', 'true');
    await expect(full.getAttribute('aria-label')).toBe('18, Full, Wednesday, November 18, 2026, Fully booked');
    /* reachable by keyboard, but nothing picks it */
    before.focus();
    await userEvent.keyboard('{ArrowRight}');
    await waitFor(() => expect(document.activeElement).toBe(full));
    await userEvent.keyboard('{Enter}');
    await userEvent.keyboard(' ');
    full.click();
    await expect(args.onDaySelect).not.toHaveBeenCalled();
    await expect(full).toHaveAttribute('aria-pressed', 'false');
  },
};

/** `selectedDate` alone marks a day that still opens on a press, so it is no toggle: the name says it is selected. */
export const SelectedWithoutPicking: Story = {
  args: {events: [], defaultView: 'month', views: ['month', 'day'], selectedDate: '2026-11-13', sidebar: false, onViewChange: fn()},
  play: async ({canvasElement, args, userEvent}) => {
    const picked = await waitFor(() => pickCell(canvasElement, 'Friday, November 13'));
    await expect(picked).not.toHaveAttribute('aria-pressed');
    await expect(picked.getAttribute('aria-label')).toBe('Friday, November 13, 2026, selected, 0 events');
    const other = pickCell(canvasElement, 'Tuesday, November 17');
    await expect(other).not.toHaveAttribute('aria-pressed');
    await expect(other.getAttribute('aria-label')).not.toContain('selected');
    await userEvent.click(picked);
    await expect(args.onViewChange).toHaveBeenLastCalledWith('day');
  },
};

/** `isDayDisabled` alone: the other days still open as they did, and none is a toggle. */
export const UnavailableWithoutPicking: Story = {
  args: {events: [], defaultView: 'month', views: ['month', 'day'], isDayDisabled: closed, sidebar: false, onViewChange: fn(), onDateChange: fn()},
  play: async ({canvasElement, args, userEvent}) => {
    const full = await waitFor(() => pickCell(canvasElement, 'Wednesday, November 18'));
    await expect(full).not.toHaveAttribute('aria-pressed');
    full.click();
    full.focus();
    await userEvent.keyboard('{Enter}');
    await userEvent.keyboard(' ');
    await expect(args.onViewChange).not.toHaveBeenCalled();
    await expect(args.onDateChange).not.toHaveBeenCalled();
    await userEvent.click(pickCell(canvasElement, 'Tuesday, November 17'));
    await expect(args.onViewChange).toHaveBeenCalledWith('day');
  },
};

/** An unavailable today is outlined, not filled: its faded number would be lost on the fill. */
export const UnavailableToday: Story = {
  args: {events: [], defaultView: 'month', views: ['month'], isDayDisabled: (d: string) => d === '2026-11-12', sidebar: false},
  play: async ({canvasElement}) => {
    const today = await waitFor(() => pickCell(canvasElement, 'Thursday, November 12'));
    const badge = [...today.querySelectorAll<HTMLElement>('div')].find((n) => !n.children.length && n.textContent === '12')!.parentElement!;
    await expect(getComputedStyle(badge).backgroundColor).toBe('rgba(0, 0, 0, 0)');
    await expect(getComputedStyle(badge).borderTopWidth).toBe('1px');
  },
};

export const PickADayRightToLeft: Story = {
  args: {...bookingArgs, rtl: true},
  decorators: [rtlDirAndFlag],
  render: (args) => <BookingFrame {...args} />,
  play: async ({canvasElement, args, userEvent}) => {
    (await waitFor(() => pickCell(canvasElement, 'Friday, November 13'))).focus();
    await userEvent.keyboard('{ArrowLeft}{ArrowLeft}{ArrowLeft}{ArrowLeft}');
    await waitFor(() => expect(document.activeElement).toBe(pickCell(canvasElement, 'Tuesday, November 17')));
    await userEvent.keyboard('{Enter}');
    await expect(args.onDaySelect).toHaveBeenCalledWith('2026-11-17');
  },
};

export const PickADayNarrowDark: Story = {
  args: bookingArgs,
  decorators: [narrow],
  globals: {mode: 'dark'},
  render: (args) => <BookingFrame {...args} />,
  play: async ({canvasElement}) => {
    await waitFor(() => expect(pickCell(canvasElement, 'Thursday, November 12').textContent).toContain('4 free'));
  },
};

/** A swipe picks nothing. A browser sends the day under a mouse drag a click after the release, in the same task, and a
    day of the last week of December is also in January's grid, so it is still there to receive it. A synthetic drag on a
    day does not swipe, so this one drags the weekday header and sends that click itself. */
export const PickADaySwipe: Story = {
  args: {...bookingArgs, defaultDate: '2026-12-10'},
  decorators: [(Story: React.ComponentType) => <View style={{width: 800} as never}><Story /></View>],
  render: (args) => <BookingFrame {...args} />,
  play: async ({canvasElement, args, userEvent}) => {
    const day = await waitFor(() => {
      const d = pickCell(canvasElement, 'Monday, December 28,');
      expect(d.getBoundingClientRect().width).toBeLessThan(120);
      return d;
    });
    const header = within(canvasElement).getAllByText('Sun')[0]?.parentElement?.parentElement as HTMLElement;
    const mouse = (type: string, frac: number) => header.dispatchEvent(new MouseEvent(type, {...pointAt(header, frac), bubbles: true, cancelable: true, button: 0, buttons: type === 'mouseup' ? 0 : 1}));
    mouse('mousedown', 0.85);
    await pause(50);
    mouse('mousemove', 0.5);
    await pause(50);
    mouse('mousemove', 0.15);
    await pause(50);
    mouse('mouseup', 0.15);
    day.click();
    await within(canvasElement).findByRole('heading', {name: 'January 2027'});
    await expect(args.onDaySelect).not.toHaveBeenCalled();
    await expect(args.onDateChange).toHaveBeenCalledTimes(1);
    /* the next press is a pick again */
    await pause(50);
    await userEvent.click(pickCell(canvasElement, 'Tuesday, January 12,'));
    await expect(args.onDaySelect).toHaveBeenCalledWith('2027-01-12');
  },
};

/** The description has its own line: event chips start below it and "+N" stays under them. */
export const PickADayWithEvents: Story = {
  args: {...bookingArgs, events: manyEvents, height: 720},
  render: (args) => <BookingFrame {...args} />,
  play: async ({canvasElement}) => {
    const cell = await waitFor(() => pickCell(canvasElement, 'Thursday, November 12'));
    await waitFor(() => {
      const text = (t: (s: string) => boolean) => [...cell.querySelectorAll<HTMLElement>('div')].find((n) => !n.children.length && t(n.textContent ?? ''));
      const note = text((s) => s === '4 free')!.getBoundingClientRect();
      const more = text((s) => /^\+\d+/.test(s))!.getBoundingClientRect();
      const chips = [...canvasElement.querySelectorAll<HTMLElement>('[role="button"][aria-label^="Event "], [role="button"][aria-label*=", Event "]')]
        .map((n) => n.getBoundingClientRect()).filter((r) => r.left >= cell.getBoundingClientRect().left - 1 && r.right <= cell.getBoundingClientRect().right + 1 && r.top >= cell.getBoundingClientRect().top && r.bottom <= cell.getBoundingClientRect().bottom);
      expect(chips.length).toBeGreaterThan(0);
      for (const r of chips) { expect(r.top).toBeGreaterThanOrEqual(note.bottom - 1); expect(r.bottom).toBeLessThanOrEqual(more.top + 1); }
    });
  },
};

/* ── keyboard reach of the week headers, year days and mini month ─────────────────────────────────
   Each group is one tab stop, reached with Tab, with the arrows moving inside it. */
const named = (root: HTMLElement, prefix: string) => buttonLabelled(root, (l) => l.startsWith(prefix));
/* Tab until the element has the focus: fails when it is not in the tab order. */
const tabTo = async (find: () => HTMLElement) => {
  for (let i = 0; i < 80 && document.activeElement !== find(); i++) await userEvent.tab();
  await expect(find()).toHaveFocus();
};
/* [key, name of the day that takes the focus] */
const walk = async (root: HTMLElement, steps: Array<[string, string]>) => {
  for (const [key, name] of steps) {
    await userEvent.keyboard(key);
    await waitFor(() => expect(named(root, name)).toHaveFocus());
  }
};
const tabStops = (root: HTMLElement, match: (label: string) => boolean) =>
  [...root.querySelectorAll<HTMLElement>('[role="button"], button')].filter((n) => n.tabIndex === 0 && match(n.getAttribute('aria-label') ?? ''));

/** The week's day headers are one tab stop; the arrows and Home/End move between them, and Enter opens the day. */
export const KeyboardDayHeaders: Story = {
  args: {sidebar: false, onViewChange: fn()},
  play: async ({args, canvasElement}) => {
    await expect(tabStops(canvasElement, (l) => /, Open /.test(l))).toHaveLength(1);
    await tabTo(() => named(canvasElement, 'Thu 12, Open'));
    await walk(canvasElement, [['{ArrowRight}', 'Fri 13, Open'], ['{ArrowLeft}', 'Thu 12, Open'], ['{End}', 'Sat 14, Open'], ['{ArrowRight}', 'Sat 14, Open'], ['{Home}', 'Sun 8, Open']]);
    await userEvent.keyboard('{Enter}');
    await waitFor(() => expect(args.onViewChange).toHaveBeenCalledWith('day'));
  },
};
/** The same right to left: ArrowRight goes to the earlier day. */
export const KeyboardDayHeadersRtl: Story = {
  args: {sidebar: false, rtl: true},
  play: async ({canvasElement}) => {
    await tabTo(() => named(canvasElement, 'Thu 12, Open'));
    await walk(canvasElement, [['{ArrowRight}', 'Wed 11, Open']]);
  },
};

/** The year's days are one tab stop: arrows by day and week, PageUp/PageDown by month, without leaving the year. */
export const KeyboardYearDays: Story = {
  args: {view: 'year', sidebar: false, onDateChange: fn()},
  play: async ({args, canvasElement}) => {
    await expect(tabStops(canvasElement, (l) => / 2026, \d+ events?/.test(l))).toHaveLength(1);
    await tabTo(() => named(canvasElement, 'Thursday, November 12, 2026'));
    await walk(canvasElement, [
      ['{ArrowRight}', 'Friday, November 13, 2026'], ['{ArrowDown}', 'Friday, November 20, 2026'], ['{Home}', 'Sunday, November 15, 2026'],
      ['{PageDown}', 'Tuesday, December 15, 2026'], ['{PageDown}', 'Tuesday, December 15, 2026'], ['{PageUp}', 'Sunday, November 15, 2026'],
    ]);
    /* the calendar's own PageUp/PageDown did not move the year */
    await expect(args.onDateChange).not.toHaveBeenCalled();
  },
};

/** The mini month is one tab stop; a move out of the month shows that month, and Enter picks the day. */
export const KeyboardMiniMonth: Story = {
  args: {sidebar: true, height: 640, onDateChange: fn()},
  decorators: [(Story) => <View style={{width: 1100} as never}><Story /></View>],
  play: async ({args, canvasElement}) => {
    const exact = (name: string) => buttonLabelled(canvasElement, (l) => l === name);
    await waitFor(() => expect(tabStops(canvasElement, (l) => /^\w+day, \w+ \d+, \d{4}$/.test(l))).toHaveLength(1));
    await tabTo(() => exact('Thursday, November 12, 2026'));
    await walk(canvasElement, [['{ArrowDown}', 'Thursday, November 19, 2026'], ['{PageDown}', 'Saturday, December 19, 2026'], ['{ArrowDown}', 'Saturday, December 26, 2026'], ['{ArrowDown}', 'Saturday, January 2, 2027']]);
    await expect(args.onDateChange).not.toHaveBeenCalled();
    await userEvent.keyboard('{Enter}');
    await waitFor(() => expect(args.onDateChange).toHaveBeenCalledWith('2027-01-02'));
  },
};

/** Right to left, Alt+ArrowRight moves the focused event to the earlier day. */
export const RtlAltArrowNudge: Story = {
  args: {rtl: true, sidebar: false, showEventDetails: false, onEventChange: fn()},
  play: async ({args, canvasElement}) => {
    (await launchCall(canvasElement)).focus();
    await userEvent.keyboard('{Alt>}{ArrowRight}{/Alt}');
    await waitFor(() => expect(args.onEventChange).toHaveBeenCalled());
    await expect((args.onEventChange as ReturnType<typeof fn>).mock.calls[0]![0].start).toContain('2026-11-11');
  },
};
/** Right to left, ArrowRight in the view picker goes to the option before (3 days, from Week). */
export const RtlViewPickerArrows: Story = {
  args: {rtl: true, onViewChange: fn()},
  play: async ({args, canvasElement}) => {
    const c = within(canvasElement);
    c.getByRole('radio', {name: 'Week'}).focus();
    await userEvent.keyboard('{ArrowRight}');
    await waitFor(() => expect(args.onViewChange).toHaveBeenCalledTimes(1));
    await expect((args.onViewChange as ReturnType<typeof fn>).mock.calls[0]![0]).toBe('days');
  },
};
/** Right to left, the mini month's chevrons are mirrored like the toolbar's. */
export const RtlMiniMonthChevrons: Story = {
  args: {rtl: true, sidebar: true},
  decorators: [(Story) => <View style={{width: 1100} as never}><Story /></View>],
  play: async ({canvasElement}) => {
    const c = within(canvasElement);
    await waitFor(() => expect(c.getAllByRole('button', {name: 'Previous period'})).toHaveLength(2));
    for (const b of c.getAllByRole('button', {name: 'Previous period'})) await expect(b).toHaveTextContent('chevron_right');
    for (const b of c.getAllByRole('button', {name: 'Next period'})) await expect(b).toHaveTextContent('chevron_left');
  },
};
/** A grey day of the next month has the same state layers, on the dark surface too. */
export const StateLayersOutOfMonthDayDark: Story = {
  ...StateLayersMonthDay,
  globals: {mode: 'dark'},
  play: layersPlay((r) => buttonLabelled(r, (l) => /^(1, .*)?Tuesday, December 1,/.test(l)), true, true),
};

/** J, K and PageDown move the period from a focused day header: focus goes to the same column of the new week. */
export const KeyboardDayHeaderPeriod: Story = {
  args: {sidebar: false},
  play: async ({canvasElement}) => {
    await tabTo(() => named(canvasElement, 'Thu 12, Open'));
    await walk(canvasElement, [['{ArrowRight}', 'Fri 13, Open'], ['j', 'Fri 20, Open'], ['k', 'Fri 13, Open'], ['{PageDown}', 'Fri 20, Open'], ['{PageUp}', 'Fri 13, Open']]);
  },
};
/** J and K on a year day change the year: focus goes to the same date in it. */
export const KeyboardYearDayPeriod: Story = {
  args: {defaultView: 'year', sidebar: false},
  play: async ({canvasElement}) => {
    await tabTo(() => named(canvasElement, 'Thursday, November 12, 2026'));
    await walk(canvasElement, [['j', 'Friday, November 12, 2027'], ['k', 'Thursday, November 12, 2026']]);
  },
};
/** Home and End on a week that crosses the year stop at the year's first and last day. */
export const KeyboardYearDayEdges: Story = {
  args: {view: 'year', sidebar: false, date: '2026-12-29'},
  play: async ({canvasElement}) => {
    await tabTo(() => named(canvasElement, 'Tuesday, December 29, 2026'));
    await walk(canvasElement, [['{End}', 'Thursday, December 31, 2026']]);
  },
};
export const KeyboardYearDayFirstWeek: Story = {
  args: {view: 'year', sidebar: false, date: '2026-01-02'},
  play: async ({canvasElement}) => {
    await tabTo(() => named(canvasElement, 'Friday, January 2, 2026'));
    await walk(canvasElement, [['{Home}', 'Thursday, January 1, 2026']]);
  },
};
/** J on a mini month day that moves the mini month elsewhere keeps the focus in it. */
export const KeyboardMiniMonthPeriod: Story = {
  args: {defaultView: 'month', sidebar: true, height: 640},
  decorators: [(Story) => <View style={{width: 1100} as never}><Story /></View>],
  play: async ({canvasElement}) => {
    const exact = (name: string) => buttonLabelled(canvasElement, (l) => l === name);
    await waitFor(() => expect(exact('Thursday, November 12, 2026')).toBeTruthy());
    await tabTo(() => exact('Thursday, November 12, 2026'));
    await userEvent.keyboard('j');
    await waitFor(() => expect(document.activeElement?.getAttribute('aria-label')).toBe('Thursday, December 10, 2026'));
    /* back a month, December 10 is still drawn among November's grey days, so the focus stays on it */
    await userEvent.keyboard('k');
    await waitFor(() => expect(buttonLabelled(canvasElement, (l) => l === 'Sunday, November 1, 2026')).toBeInTheDocument());
    await expect(exact('Thursday, December 10, 2026')).toHaveFocus();
  },
};
