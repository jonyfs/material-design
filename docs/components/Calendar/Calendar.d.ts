/** A calendar event as the caller stores it. Times are ISO strings, epoch ms or Date; all-day uses day keys. */
export interface CalendarEvent {
  id: string | number;
  title?: string;
  /** ISO instant ('2026-11-11T12:00:00-03:00'), epoch ms, Date — or a day key ('2026-11-11') for all-day. */
  start: string | number | Date;
  /** Exclusive end. All-day: the day AFTER the last day ('2026-11-14' ends on the 13th). Defaults to 30 min / 1 day. */
  end?: string | number | Date;
  allDay?: boolean;
  /** RFC 5545 rule: FREQ DAILY|WEEKLY|MONTHLY|YEARLY, INTERVAL, COUNT, UNTIL, BYDAY (2MO, -1FR), BYMONTHDAY (-1), BYMONTH, BYSETPOS, WKST. */
  rrule?: string;
  /** Occurrences removed from the series: ISO instants of their original start, or day keys for all-day series. */
  exdates?: Array<string | number>;
  /** Marks an override of one occurrence: the master's id plus the occurrence's ORIGINAL start. */
  recurringEventId?: string | number;
  originalStart?: string | number;
  /** Wall-clock zone the series repeats in (IANA). Defaults to the calendar's `timeZone`. */
  timeZone?: string;
  calendarId?: string | number;
  /** Hex colour or a role name ('primary' | 'secondary' | 'tertiary' | 'error'); overrides the calendar's. */
  color?: string;
  location?: string;
  description?: string;
  conferenceUrl?: string;
  attendees?: Array<{ name?: string; email?: string; status?: 'accepted' | 'tentative' | 'declined' | 'needsAction' }>;
  status?: 'confirmed' | 'tentative' | 'cancelled';
  visibility?: 'public' | 'private';
  /** Show as "Busy" with no details (someone else's private event). */
  busyOnly?: boolean;
  /** false = read-only: not draggable, no edit/delete. */
  editable?: boolean;
  /** Row in the resource timeline. */
  resourceId?: string | number;
  [extra: string]: unknown;
}
/** An event as rendered: the input plus resolved instants, day keys (end exclusive) and, for a series, its occurrence data. */
export interface CalendarOccurrence extends CalendarEvent {
  key: string; startMs: number; endMs: number; startKey: string; endKey: string; allDay: boolean;
  recurringId?: string; originalStart?: string | number;
}
export type CalendarOp = { op: 'put'; event: CalendarEvent } | { op: 'del'; id: string | number };
export type CalendarView = 'day' | 'days' | 'week' | 'workweek' | 'month' | 'year' | 'list' | 'timeline';

/** React Native only. A second action on an event, beside opening it. */
export interface CalendarEventAction { name: string; label: string; disabled?: boolean; }

export interface CalendarProps {
  /** Controlled list. Pair with `onEventsChange`. */
  events?: CalendarEvent[];
  /** Uncontrolled initial list; the calendar keeps its own copy. */
  defaultEvents?: CalendarEvent[];
  /** Every change (and every lazy load) as the next full list plus the ops that produced it. */
  onEventsChange?: (next: CalendarEvent[], info: { ops: CalendarOp[]; label: string }) => void;
  /** Per-event persistence hooks. Return a rejected promise to roll the change back (optimistic UI). */
  onEventCreate?: (event: CalendarEvent) => void | Promise<unknown>;
  onEventChange?: (event: CalendarEvent, info: { previous: CalendarEvent; label: string }) => void | Promise<unknown>;
  onEventDelete?: (event: CalendarEvent) => void | Promise<unknown>;
  onEventClick?: (occurrence: CalendarOccurrence) => void;
  /**
   * React Native only. The actions of one event, e.g. "Reschedule". A screen reader gets the enabled ones as custom
   * actions on the event. Under react-native-web, Shift+F10, the Menu key or a right click on the event opens a menu,
   * which shows disabled ones as disabled. Works with `readOnly`; the consumer handles the action.
   * A month day whose "+N" folds events with actions opens them the same ways (on a device, through one "Event actions"
   * custom action), in a menu grouped by event. So does a time grid "+N" whose press opens no other view.
   */
  eventActions?: (occurrence: CalendarOccurrence) => CalendarEventAction[];
  /** React Native only. An action of `eventActions` was chosen. */
  onEventAction?: (occurrence: CalendarOccurrence, name: string) => void;
  /** Veto before a move/resize/edit is applied: return false (or a promise of false) to refuse. */
  onBeforeEventChange?: (change: { event: CalendarOccurrence; patch: Partial<CalendarEvent>; scope: 'this' | 'following' | 'all' }) => boolean | void | Promise<boolean | void>;
  /** Lazy loading by visible range; results are cached and the neighbouring periods prefetched. */
  loadEvents?: (range: { start: string; end: string; startMs: number; endMs: number }) => Promise<CalendarEvent[]>;
  calendars?: Array<{ id: string | number; name: string; color?: string }>;
  /** Rows for the 'timeline' view; consecutive rows with the same `group` share a header. */
  resources?: Array<{ id: string | number; name: string; group?: string; capacity?: string }>;
  view?: CalendarView; defaultView?: CalendarView; onViewChange?: (view: CalendarView) => void;
  /** React Native only. The views the picker and the keyboard shortcuts offer, in this order (all of them). A `view` not listed shows the first one. A press on a day or "+N" opens a listed view that shows the day with wider columns, or `list`. */
  views?: CalendarView[];
  /** Day key ('YYYY-MM-DD') the view is anchored on. */
  date?: string; defaultDate?: string; onDateChange?: (date: string) => void;
  /** React Native only, month view. The picked day (`YYYY-MM-DD`): drawn filled and announced as selected (by its pressed state with `onDaySelect`, otherwise in its name). Today is then outlined. */
  selectedDate?: string;
  /** React Native only, month view. A press on a day picks it instead of opening it. Not called when the person only moves between months. */
  onDaySelect?: (date: string) => void;
  /** React Native only, month view. `true` or a reason, as on `DatePicker`: the day cannot be pressed, stays reachable by keyboard and screen reader, and the reason is announced. */
  isDayDisabled?: (date: string) => boolean | string | null | undefined;
  /** React Native only, month view. A short text drawn in the day's cell and said in its name, e.g. "4 free". */
  dayDescription?: (date: string) => string | undefined;
  onRangeChange?: (range: { view: CalendarView; start: string; end: string; startMs: number; endMs: number }) => void;
  /** BCP 47. Defaults to 'en'. 'en' and 'pt-BR' strings ship; others format dates natively with English UI text unless `strings` is given. */
  locale?: string;
  /** Mirror the previous/next chevrons, swipe direction and horizontal arrow keys. In React Native it defaults to the computed `direction` of the Calendar's root element on the web (a `dir="rtl"` page mirrors it), and to `I18nManager.isRTL` on a device. Setting the prop does not mirror the layout; `dir="rtl"` on a parent does. */
  rtl?: boolean;
  /** IANA zone the grid is drawn in. Defaults to the browser's. */
  timeZone?: string;
  /** A second hour column, e.g. 'Europe/Lisbon'. Hidden on compact widths. */
  secondaryTimeZone?: string;
  /** 0 = Sunday. Defaults to the locale's first day. */
  weekStart?: number;
  /** Columns of the 'days' view (3 by default). */
  days?: number;
  hideWeekends?: boolean;
  showWeekNumbers?: boolean;
  /** Shaded outside these hours; also the window "next free slot" searches. */
  businessHours?: { days: number[]; start: number; end: number };
  /** Snap for drag, resize and keyboard moves (15). */
  slotMinutes?: number;
  /** Duration of a click-created event (60). */
  defaultDuration?: number;
  /** Pixels per hour (48); +/−, Ctrl+wheel and the toolbar zoom it between 24 and 144. */
  hourHeight?: number;
  /** React Native only. Shortest event block of a time grid, in dp (48), grown with the font scale. Events too close for it sit side by side; a column with no room for that keeps the title-line height. */
  minEventHeight?: number;
  /** Where the grid opens when today is not in view (8). */
  scrollToHour?: number;
  /** 'BR' (default for pt-BR) computes Brazilian national holidays, Easter-based ones included; a Map<dayKey, {name}> supplies your own; false hides them. */
  holidays?: 'BR' | false | Map<string, { name: string; type?: string }>;
  readOnly?: boolean;
  /** React Native only. `false` never opens the built-in details sheet (true). `onEventClick` still fires. */
  showEventDetails?: boolean;
  /** React Native only. `false` removes the search button and the `/` shortcut (true). */
  searchable?: boolean;
  sidebar?: boolean;
  fab?: boolean;
  /** Height of the whole component (720). */
  height?: number | string;
  density?: 'comfortable' | 'compact';
  hour12?: boolean;
  /** Override any UI string (see CAL_STRINGS in the source). React Native: `dayView` alone also names `dayList` and `dayGo`. */
  strings?: Record<string, unknown>;
  /** Replace the inside of a time-grid event. React Native also uses it for agenda rows (beside the time) and resource bars, and draws its pressed, hover and focus layer over it. */
  renderEvent?: (occurrence: CalendarOccurrence, info: { short: boolean }) => React.ReactNode;
  /** Remember view, zoom, density, sidebar and hidden calendars in localStorage under this key. */
  persistKey?: string;
  /** Mirror view and date in location.hash (#cal=week/2026-11-11) for shareable links. */
  syncUrl?: boolean;
  /** Fixed "now" in epoch ms (tests, screenshots). */
  now?: number;
  reducedMotion?: boolean;
  autoFocus?: boolean;
  className?: string;
  style?: object;
  'aria-label'?: string;
}
/** Full calendar: day, N days, week, work week, month, year heat map, virtualised agenda list and resource timeline. */
export declare function Calendar(props: CalendarProps): import('react').JSX.Element;

/** The pure engine behind Calendar — dates and zones, RRULE, layout, natural language, ICS, free slots, edits. */
export declare const CalendarCore: {
  keyOf(ms: number, tz: string): string;
  dayStart(key: string, tz: string): number;
  fromZoned(y: number, m: number, d: number, h: number, mi: number, tz: string): number;
  zoned(ms: number, tz: string): { y: number; m: number; d: number; h: number; mi: number; s: number; wd: number };
  addDays(key: string, n: number): string;
  viewDays(view: CalendarView, date: string, o?: { weekStart?: number; days?: number; hideWeekends?: boolean }): string[];
  normalize(ev: CalendarEvent, tz: string): CalendarOccurrence;
  expand(ev: CalendarOccurrence, fromMs: number, toMs: number, tz: string): CalendarOccurrence[];
  prepare(events: CalendarEvent[], tz: string): unknown;
  rangeIndex(prepared: unknown, fromMs: number, toMs: number, tz: string): { byDay: Map<string, CalendarOccurrence[]>; all: CalendarOccurrence[] };
  describeRRule(rrule: string, locale?: string): string;
  parseQuick(text: string, nowMs: number, tz: string): { title: string; allDay: boolean; startMs?: number; endMs?: number; startKey: string; location?: string; hasDate: boolean; hasTime: boolean } | null;
  parseGoTo(text: string, todayKey: string): string | null;
  nextFreeSlot(busy: Array<{ startMs: number; endMs: number }>, fromMs: number, minutes: number, o: { tz: string; start?: number; end?: number; days?: number[]; horizon?: number }): number | null;
  holidaysBR(year: number): Map<string, { name: string; type: 'national' | 'optional' | 'observance' }>;
  matchQuery(ev: CalendarEvent, query: string, calendars?: Record<string, { name: string }>): boolean;
  toICS(events: CalendarEvent[], tz: string): string;
  parseICS(text: string, tz: string): CalendarEvent[];
  applyOps(events: CalendarEvent[], ops: CalendarOp[]): { next: CalendarEvent[]; inverse: CalendarOp[] };
  editOccurrence(events: CalendarEvent[], occ: CalendarOccurrence, patch: Partial<CalendarEvent>, scope: 'this' | 'following' | 'all', tz: string): CalendarOp[];
  deleteOccurrence(events: CalendarEvent[], occ: CalendarOccurrence, scope: 'this' | 'following' | 'all'): CalendarOp[];
  eventColors(hex: string, mode: 'light' | 'dark'): { bg: string; fg: string; accent: string };
  contrast(a: string, b: string): number;
  [helper: string]: unknown;
};
