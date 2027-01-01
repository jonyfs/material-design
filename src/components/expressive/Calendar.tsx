import React from 'react';
import * as RN from '../../rn';
import {View, Text, Pressable, ScrollView, TextInput, StyleSheet, I18nManager, Animated, Easing, Dimensions, Platform, PanResponder, useWindowDimensions, AccessibilityInfo, findNodeHandle} from '../../rn';
import {easing} from '../../theme/easing.js';
import {useTheme} from '../../theme/ThemeContext';
import {Icon} from '../core/Icon';
import {elementDirection} from '../../rtl';
import {IconButton} from '../buttons/IconButton';
import {StateLayer} from '../StateLayer';
import {Menu} from '../navigation/Menu';
import {GroupedMenu, type GroupedMenuGroup} from '../navigation/GroupedMenu';
import {moveFocus} from '../navigation/screenReader';
/* The engine is the web Calendar's own: `components/src/calendar/calendar-core.js`, imported, never
   copied. It has no React and no DOM (dates, zones, RRULE, layout, natural language, edits), and it
   is an ES module whose default export is the engine. A second
   engine here would drift from the web one the first time either learned a new RRULE part. */
import CalendarCoreModule from '../../calendar/calendar-core';
import SizeModule from '../../calendar/size-class';
const SZ = ((SizeModule as unknown as {default?: unknown}).default ?? SizeModule) as {sizeClass(w: number): string; swipeDirection(dx: number, dy: number, rtl: boolean): number; chevronNames(rtl: boolean): {prev: string; next: string}; arrowStep(key: string, rtl: boolean): number; blockSizes(titleLine: number, timeLine: number, minEventHeight: number, fontScale: number): {linePx: number; tallPx: number; shortBelow: number; twoLinesFrom: number}; scaledHourHeight(hourHeight: number, fontScale: number): number; slotMinutesFor(px: number, hourHeight: number): number; gapCut(slotPx: number, heightPx: number): number; moreFitsUnder(headH: number, lineH: number, cellH: number): boolean; MORE_BOTTOM: number};
const {sizeClass, swipeDirection, chevronNames, arrowStep, blockSizes} = SZ;
import ViewsModule from '../../calendar/view-choice';
type ViewChoice = {view: CalendarView; effView: CalendarView; options: Array<{show: CalendarView; value: CalendarView}>; allows: (v: CalendarView) => boolean};
const VC = ((ViewsModule as unknown as {default?: unknown}).default ?? ViewsModule) as {chooseViews(o: {views?: CalendarView[] | undefined; current: CalendarView; compact: boolean; hasResources: boolean}): ViewChoice; dayTarget(o: {from: CalendarView; fold: boolean; compact: boolean; allows: (v: CalendarView) => boolean; shows: (v: CalendarView) => boolean}): CalendarView | undefined};
import CopyModule from '../../calendar/calendar-copy';
const CP = ((CopyModule as unknown as {default?: unknown}).default ?? CopyModule) as {
  fillDayNames(merged: Record<string, unknown>, base: Record<string, unknown>): Record<string, unknown>;
  mergeLabels(base: Record<string, unknown>, ...src: Array<Record<string, unknown> | undefined>): Record<string, unknown>;
  compactTitle(locale: string, options: Intl.DateTimeFormatOptions, start: Date, end: Date | undefined, year: number): string;
  bottomInset(fab: boolean): number; showEmptyHint(o: {fab: boolean; readOnly: boolean}): boolean; DEFAULT_LOCALE: string;
  eventName(shown: string[], parts: string[], time?: string): string;
  moreLabel(width: number, n: number, more: (n: number) => string, fontScale?: number): string;
  monthDayName(o: {num: string; full: string; events: string; count?: number; picking?: boolean; selected?: string | undefined; note?: string | undefined; reason?: string | undefined; holiday?: string | undefined; holidayShown?: boolean; hidden?: number; shownMore?: string; more: (n: number) => string}): string;
};
import ActionsModule from '../../calendar/event-actions';
type A11yAction = {name: string; label?: string};
type Box = {left: number; top: number; width: number; height: number};
const EA = ((ActionsModule as unknown as {default?: unknown}).default ?? ActionsModule) as {
  mergeActions(own: A11yAction[], actions: CalendarEventAction[]): A11yAction[];
  consumerName(actionName: string, actions: CalendarEventAction[]): string | null;
  isMenuKey(e: {key: string; shiftKey?: boolean}): boolean;
  menuPosition(at: Box, box: {width: number; height: number}, rows: number, rtl: boolean, width?: number, height?: number): {left: number; top: number};
  foldGroups(entries: Array<{key: string; heading: string; actions: CalendarEventAction[]}>, native: boolean): GroupedMenuGroup[];
};
const {monthDayName, mergeLabels, fillDayNames, compactTitle, bottomInset, showEmptyHint, DEFAULT_LOCALE, eventName, moreLabel} = CP;

/** A new period arrives, so it decelerates. */
const ARRIVE = easing('standardDecelerate', Easing);

/**
 * Calendar — React Native.
 *
 * The same component as the web `Calendar` (`components/Calendar/Calendar.d.ts` is the contract), drawn
 * with the RN primitives of the seam: day, N days, week, work week, month, year heat map, a
 * virtualised agenda list and a resource timeline, over one event model, with selection, recurrence
 * scopes, undo, optimistic persistence hooks, lazy loading and time zones.
 *
 * What it is NOT, because React Native cannot be (the README lists every one): no hover, no
 * pixel-precise drag or resize of an event, no Ctrl+wheel zoom, no `localStorage` (`persistKey`), no
 * `location.hash` (`syncUrl`), no print, no `.ics` file picker, no `prefers-contrast` media query. An
 * event is moved and resized by keyboard (web) or by the screen reader's custom actions (device), and
 * created by pressing the grid, which opens the quick-add sheet at the pressed slot.
 *
 * Layout: RN has no CSS grid and no `ResizeObserver`. Every grid is flex rows of fixed-width cells,
 * and the width comes from `onLayout`. Size classes follow Material 3 (compact < 600 dp, medium 600-839, expanded >= 840). Below 600 dp the week
 * becomes three days, the month shows dots instead of clipped titles, and a horizontal swipe moves a period.
 */

/* ── the contract (mirrors components/Calendar/Calendar.d.ts) ───────────────────────────────── */
export interface CalendarEvent {
  id: string | number;
  title?: string;
  start: string | number | Date;
  end?: string | number | Date;
  allDay?: boolean;
  rrule?: string;
  exdates?: Array<string | number>;
  recurringEventId?: string | number;
  originalStart?: string | number;
  timeZone?: string;
  calendarId?: string | number;
  color?: string;
  location?: string;
  description?: string;
  conferenceUrl?: string;
  attendees?: Array<{name?: string; email?: string; status?: 'accepted' | 'tentative' | 'declined' | 'needsAction'}>;
  status?: 'confirmed' | 'tentative' | 'cancelled';
  visibility?: 'public' | 'private';
  busyOnly?: boolean;
  editable?: boolean;
  resourceId?: string | number;
  [extra: string]: unknown;
}
export interface CalendarOccurrence extends CalendarEvent {
  key: string; startMs: number; endMs: number; startKey: string; endKey: string; allDay: boolean;
  recurringId?: string; originalStart?: string | number;
}
export type CalendarOp = {op: 'put'; event: CalendarEvent} | {op: 'del'; id: string | number};
export type CalendarView = 'day' | 'days' | 'week' | 'workweek' | 'month' | 'year' | 'list' | 'timeline';
type Scope = 'this' | 'following' | 'all';

/** A second action on an event, beside opening it. */
export interface CalendarEventAction { name: string; label: string; disabled?: boolean; }
export interface CalendarProps {
  events?: CalendarEvent[];
  defaultEvents?: CalendarEvent[];
  onEventsChange?: (next: CalendarEvent[], info: {ops: CalendarOp[]; label: string}) => void;
  onEventCreate?: (event: CalendarEvent) => void | Promise<unknown>;
  onEventChange?: (event: CalendarEvent, info: {previous: CalendarEvent; label: string}) => void | Promise<unknown>;
  onEventDelete?: (event: CalendarEvent) => void | Promise<unknown>;
  onEventClick?: (occurrence: CalendarOccurrence) => void;
  /** The actions of one event. Screen readers get them as custom actions; on the web Shift+F10, the Menu key or a right click opens them. Works with `readOnly`. */
  eventActions?: (occurrence: CalendarOccurrence) => CalendarEventAction[];
  onEventAction?: (occurrence: CalendarOccurrence, name: string) => void;
  onBeforeEventChange?: (change: {event: CalendarOccurrence; patch: Partial<CalendarEvent>; scope: Scope}) => boolean | void | Promise<boolean | void>;
  loadEvents?: (range: {start: string; end: string; startMs: number; endMs: number}) => Promise<CalendarEvent[]>;
  calendars?: Array<{id: string | number; name: string; color?: string}>;
  resources?: Array<{id: string | number; name: string; group?: string; capacity?: string}>;
  view?: CalendarView; defaultView?: CalendarView; onViewChange?: (view: CalendarView) => void;
  /** The views the picker and the keyboard shortcuts offer, in this order (all of them). A `view` not listed shows the first one. */
  views?: CalendarView[];
  date?: string; defaultDate?: string; onDateChange?: (date: string) => void;
  /** React Native only, month view. The picked day (`YYYY-MM-DD`): drawn filled and announced as selected (by its pressed state with `onDaySelect`, otherwise in its name). Today is then outlined. */
  selectedDate?: string;
  /** React Native only, month view. A press on a day picks it instead of opening it. Not called when the person only moves between months. */
  onDaySelect?: (date: string) => void;
  /** React Native only, month view. `true` or a reason, as on `DatePicker`: the day cannot be pressed, stays reachable by keyboard and screen reader, and the reason is announced. */
  isDayDisabled?: (date: string) => boolean | string | null | undefined;
  /** React Native only, month view. A short text drawn in the day's cell and said in its name, e.g. "4 free". */
  dayDescription?: (date: string) => string | undefined;
  onRangeChange?: (range: {view: CalendarView; start: string; end: string; startMs: number; endMs: number}) => void;
  /** BCP 47. Defaults to 'en'. 'en' and 'pt-BR' strings ship; any other locale formats dates natively with English UI text unless `strings` is given. */
  locale?: string;
  /** Mirror chevrons, swipe and arrow keys for right-to-left layouts. In React Native it defaults to the computed `direction` of the Calendar's root element on the web (a `dir="rtl"` page mirrors it), and to `I18nManager.isRTL` on a device. Setting the prop does not mirror the layout; `dir="rtl"` on a parent does. */
  rtl?: boolean;
  /** IANA zone the grid is drawn in. Defaults to the runtime's. */
  timeZone?: string;
  /** A second hour column. Hidden on compact widths. */
  secondaryTimeZone?: string;
  /** 0 = Sunday. Defaults to the locale's first day. */
  weekStart?: number;
  /** Native alias of `weekStart`, named as on `DatePicker`. `weekStart` wins when both are given. */
  firstDayOfWeek?: number;
  days?: number;
  hideWeekends?: boolean;
  showWeekNumbers?: boolean;
  businessHours?: {days: number[]; start: number; end: number};
  slotMinutes?: number;
  defaultDuration?: number;
  /** dp per hour (48), between 24 and 144; the toolbar zoom moves it in steps of 12. The time grid grows it with the font scale. */
  hourHeight?: number;
  /** Shortest event block of a time grid, in dp (48, the touch target), grown with the font scale. Events too close for it sit side by side. */
  minEventHeight?: number;
  scrollToHour?: number;
  holidays?: 'BR' | false | Map<string, {name: string; type?: string}>;
  readOnly?: boolean;
  /** `false` never opens the built-in details sheet (true). `onEventClick` still fires. */
  showEventDetails?: boolean;
  /** `false` removes the search button and the `/` shortcut (true). */
  searchable?: boolean;
  sidebar?: boolean;
  fab?: boolean;
  /** Height of the whole component (720). A number is dp; a string is passed to RN as is ('100%'). */
  height?: number | string;
  density?: 'comfortable' | 'compact';
  hour12?: boolean;
  strings?: Record<string, unknown>;
  /** Native alias of `strings`, named as on `DatePicker`. `strings` wins key by key. */
  labels?: Record<string, unknown>;
  /** The inside of an event block, agenda row or resource bar. The pressed, hover and focus layer and the focus ring are drawn over it. */
  renderEvent?: (occurrence: CalendarOccurrence, info: {short: boolean}) => React.ReactNode;
  /** Accepted for parity and IGNORED: React Native has no `localStorage`. Persist `view`/`date` yourself. */
  persistKey?: string;
  /** Accepted for parity and IGNORED: React Native has no `location.hash`. Use `view`/`date` with your router. */
  syncUrl?: boolean;
  now?: number;
  reducedMotion?: boolean;
  autoFocus?: boolean;
  /** Web only (react-native-web passes it to the root element). */
  className?: string;
  style?: object;
  'aria-label'?: string;
  accessibilityLabel?: string;
  testID?: string;
}

/* ── the engine, typed at the seam ──────────────────────────────────────────────────────────── */
type Occ = CalendarOccurrence;
type Index = {byDay: Map<string, Occ[]>; all: Occ[]};
type DayBox = {occ: Occ; col: number; span: number; cols: number; cluster: number; top: number; height: number; clipTop: boolean; clipBottom: boolean};
type Bar = {occ: Occ; start: number; span: number; lane: number; clipStart: boolean; clipEnd: boolean};
type ListRow = {type: 'header' | 'event'; dayKey: string; top: number; height: number; count?: number; item?: Occ};
type Quick = {title: string; allDay: boolean; startMs?: number; endMs?: number; startKey: string; endKey?: string; location?: string; hasDate: boolean; hasTime: boolean};
interface CoreApi {
  HOUR: number; MIN: number;
  addDays(k: string, n: number): string;
  weekday(k: string): number;
  isoWeek(k: string): number;
  keyOf(ms: number, tz: string): string;
  dayStart(k: string, tz: string): number;
  zoned(ms: number, tz: string): {y: number; m: number; d: number; h: number; mi: number};
  minutesIntoDay(ms: number, tz: string): number;
  viewDays(view: CalendarView, date: string, o?: {weekStart?: number; days?: number; hideWeekends?: boolean}): string[];
  shiftDate(view: CalendarView, date: string, n: number, o?: {days?: number}): string;
  prepare(events: CalendarEvent[], tz: string): unknown;
  rangeIndex(P: unknown, fromMs: number, toMs: number, tz: string): Index;
  queryKeys(idx: Index, keys: string[]): Occ[];
  countByDay(idx: Index): Map<string, number>;
  layoutDay(occs: Occ[], colStartMs: number, colEndMs: number, minMinutes?: number, within?: boolean): DayBox[];
  layoutBars(occs: Occ[], rowKeys: string[]): Bar[];
  holidaysBR(y: number): Map<string, {name: string; type: string}>;
  describeRRule(rrule: string, locale?: string): string;
  parseQuick(text: string, nowMs: number, tz: string, o?: {untitled?: string; defaultMinutes?: number}): Quick | null;
  matchQuery(ev: CalendarEvent, q: string, calendars?: Record<string, {name: string}>): boolean;
  applyOps(events: CalendarEvent[], ops: CalendarOp[]): {next: CalendarEvent[]; inverse: CalendarOp[]};
  editOccurrence(events: CalendarEvent[], occ: Occ, patch: Partial<CalendarEvent>, scope: Scope, tz: string): CalendarOp[];
  deleteOccurrence(events: CalendarEvent[], occ: Occ, scope: Scope): CalendarOp[];
  rawOf(occ: Occ): CalendarEvent;
  eventColors(hex: string, mode: 'light' | 'dark'): {bg: string; fg: string; accent: string};
  mix(a: string, b: string, t: number): string;
  listRows(groups: Array<{key: string; items: Occ[]}>, h?: {header: number; row: number}): ListRow[] & {total: number};
  visibleRange(rows: ListRow[], scrollTop: number, viewport: number, overscan?: number): [number, number];
}
/* The default import is the engine. A bundler that rewrites modules to CommonJS can hand back
   `{default: …}`; both shapes are accepted, so the component never paints with an undefined engine. */
const CoreRaw = CalendarCoreModule as unknown as (CoreApi & {default?: CoreApi}) | undefined;
/* Last resort: the web bundle concatenates the core as a classic script, which leaves `CalendarCore` on the
   global in a page that also loads it. A missing engine fails loudly here, not as a blank calendar. */
const CoreGlobal = (globalThis as {CalendarCore?: CoreApi}).CalendarCore;
const CC: CoreApi = (() => {
  for (const c of [CoreRaw, CoreRaw?.default, CoreGlobal]) if (c && typeof c.addDays === 'function') return c;
  throw new Error('Calendar: calendar-core.js not loaded — vendor components/src/calendar/calendar-core.js next to native/');
})();

/* ── strings ─────────────────────────────────────────────────────────────────────────────────────
   The subset of CAL_STRINGS (components/src/calendar/calendar-ui.js) this port says, copied VERBATIM:
   that file is a classic script with no export, and most of it is the web stylesheet, so it cannot be
   imported. Keep the two in step when a sentence changes there. The NATIVE block below holds the few
   sentences that exist only here (screen-reader actions, touch wording). */
type Fn1 = (n: number) => string;
type Fn2 = (a: string, b: string) => string;
const CAL_STRINGS: Record<'pt-BR' | 'en', Record<string, unknown>> = {
  'pt-BR': {
    today: 'Hoje', prev: 'Anterior', next: 'Próximo', day: 'Dia', week: 'Semana', workweek: 'Semana útil', days: 'dias', month: 'Mês', year: 'Ano', list: 'Lista', timeline: 'Recursos',
    views: 'Visão', search: 'Buscar eventos', newEvent: 'Novo evento', quickHint: 'Ex.: almoço com Ana terça 12h @Centro', more: ((n) => `+${n} mais`) as Fn1, events: ((n) => (n === 1 ? '1 evento' : `${n} eventos`)) as Fn1,
    allDay: 'Dia inteiro', untitled: '(sem título)', busy: 'Ocupado', save: 'Salvar', cancel: 'Cancelar', close: 'Fechar', duplicate: 'Duplicar', delete: 'Excluir',
    calendar: 'Calendário', location: 'Local', status: 'Status', confirmed: 'Confirmado', tentative: 'Tentativo', cancelled: 'Cancelado',
    scopeTitle: 'Evento recorrente', scopeEdit: 'Aplicar a qual ocorrência?', scopeDelete: 'Excluir qual ocorrência?', scopeThis: 'Só este evento', scopeFollowing: 'Este e os seguintes', scopeAll: 'Todos os eventos',
    eventActions: 'Ações do evento', eventActionsHint: 'Shift+F10 abre as ações do evento', readOnly: 'Somente leitura', noEvents: 'Nenhum evento',
    moved: 'Evento movido', resized: 'Duração alterada', created: 'Evento criado', deleted: 'Evento excluído', duplicated: 'Evento duplicado',
    undo: 'Desfazer', undone: 'Desfeito', reverted: 'Não foi possível salvar — alteração revertida',
    calendars: 'Calendários', week_short: 'S', weekNumber: ((n) => `Semana ${n}`) as Fn1, holiday: 'Feriado',
    zoomIn: 'Aumentar zoom', zoomOut: 'Diminuir zoom', loading: 'Carregando…',
    now: 'Agora', recurring: 'Recorrente', heat: 'Densidade de eventos', resource: 'Recurso', dayView: ((d: string) => `Abrir ${d}`) as unknown,
    announceMove: ((t, w) => `${t} movido para ${w}`) as Fn2, announceResize: ((t, w) => `${t} agora termina ${w}`) as Fn2, announceCreate: ((t, w) => `${t} criado ${w}`) as Fn2,
  },
  en: {
    today: 'Today', prev: 'Previous period', next: 'Next period', day: 'Day', week: 'Week', workweek: 'Work week', days: 'days', month: 'Month', year: 'Year', list: 'List', timeline: 'Resources',
    views: 'Calendar view', search: 'Search events', newEvent: 'New event', quickHint: 'e.g. Lunch with Ana Tuesday 12pm @Downtown', more: ((n) => `+${n} more`) as Fn1, events: ((n) => (n === 1 ? '1 event' : `${n} events`)) as Fn1,
    allDay: 'All day', untitled: 'Untitled event', busy: 'Busy', save: 'Save', cancel: 'Cancel', close: 'Close', duplicate: 'Duplicate', delete: 'Delete',
    calendar: 'Calendar', location: 'Location', status: 'Status', confirmed: 'Confirmed', tentative: 'Tentative', cancelled: 'Cancelled',
    scopeTitle: 'Recurring event', scopeEdit: 'Which events do you want to change?', scopeDelete: 'Which events do you want to delete?', scopeThis: 'This event', scopeFollowing: 'This and following events', scopeAll: 'All events',
    eventActions: 'Event actions', eventActionsHint: 'Press Shift+F10 for event actions', readOnly: 'Read-only', noEvents: 'No events to show',
    moved: 'Event moved', resized: 'Event duration changed', created: 'Event created', deleted: 'Event deleted', duplicated: 'Event duplicated',
    undo: 'Undo', undone: 'Change undone', reverted: 'Could not save the change. It was reverted.',
    calendars: 'Calendars', week_short: 'W', weekNumber: ((n) => `Week ${n}`) as Fn1, holiday: 'Holiday',
    zoomIn: 'Zoom in', zoomOut: 'Zoom out', loading: 'Loading events…',
    now: 'Now', recurring: 'Recurring', heat: 'Event density', resource: 'Resource', dayView: ((d: string) => `Open ${d}`) as unknown,
    announceMove: ((t, w) => `${t} moved to ${w}`) as Fn2, announceResize: ((t, w) => `${t} now ends ${w}`) as Fn2, announceCreate: ((t, w) => `${t} created ${w}`) as Fn2,
  },
};
const NATIVE_STRINGS: Record<'pt-BR' | 'en', Record<string, unknown>> = {
  'pt-BR': {dayList: (d: string) => `Ver ${d} na lista`, dayGo: (d: string) => `Ir para ${d}`, moveLater: 'Mover para depois', moveEarlier: 'Mover para antes', longer: 'Aumentar duração', shorter: 'Diminuir duração', noResources: 'Nenhum recurso', closeSearch: 'Fechar busca', scopeEditTitle: 'Editar evento recorrente', scopeDeleteTitle: 'Excluir evento recorrente', noEventsHint: 'Use Novo evento para adicionar um.', loadingLabel: 'Carregando eventos'},
  en: {dayList: (d: string) => `Show ${d} in the list`, dayGo: (d: string) => `Go to ${d}`, moveLater: 'Move later', moveEarlier: 'Move earlier', longer: 'Make longer', shorter: 'Make shorter', noResources: 'No resources', closeSearch: 'Close search', scopeEditTitle: 'Edit recurring event', scopeDeleteTitle: 'Delete recurring event', noEventsHint: 'Use New event to add one.', loadingLabel: 'Loading events'},
};
interface Strings {
  [k: string]: unknown;
  more: Fn1; events: Fn1; weekNumber: Fn1; dayView: (d: string) => string; dayList: (d: string) => string; dayGo: (d: string) => string; announceMove: Fn2; announceResize: Fn2; announceCreate: Fn2;
}
const str = (S: Strings, k: string) => String(S[k] ?? k);

/* ── formatting (the web's useFormat, same Intl calls) ──────────────────────────────────────── */
function useFormat(locale: string, tz: string, hour12?: boolean) {
  return React.useMemo(() => {
    const D = (o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat(locale, {timeZone: 'UTC', ...o});
    const h12 = hour12 ?? /h1[12]/.test(new Intl.DateTimeFormat(locale, {hour: 'numeric'}).resolvedOptions().hourCycle || '');
    const time = new Intl.DateTimeFormat(locale, {timeZone: tz, hour: 'numeric', minute: '2-digit', hour12: h12});
    const at = (k: string) => new Date(CC.dayStart(k, 'UTC') + 12 * 3600000);
    const f = {
      wd: D({weekday: 'short'}), dnum: D({day: 'numeric'}), monthYear: D({month: 'long', year: 'numeric'}), month: D({month: 'long'}),
      full: D({weekday: 'long', day: 'numeric', month: 'long', year: 'numeric'}), med: D({weekday: 'short', day: 'numeric', month: 'short'}),
      range: D({day: 'numeric', month: 'short', year: 'numeric'}),
    };
    const cap = (s: string) => (s ? s.charAt(0).toLocaleUpperCase(locale) + s.slice(1) : s);
    const hourFmt = new Intl.DateTimeFormat(locale, {timeZone: 'UTC', hour: 'numeric', ...(h12 ? {} : {minute: '2-digit'}), hour12: h12});
    const fr = f.range as Intl.DateTimeFormat & {formatRange?: (a: Date, b: Date) => string};
    return {
      h12,
      time: (ms: number) => time.format(ms),
      timeIn: (ms: number, zone: string) => new Intl.DateTimeFormat(locale, {timeZone: zone, hour: 'numeric', hour12: h12}).format(ms),
      hour: (h: number) => hourFmt.format(Date.UTC(2000, 0, 1, h)),
      wd: (k: string) => f.wd.format(at(k)).replace('.', ''),
      dnum: (k: string) => f.dnum.format(at(k)),
      monthYear: (k: string) => cap(f.monthYear.format(at(k))),
      month: (k: string) => cap(f.month.format(at(k))),
      full: (k: string) => cap(f.full.format(at(k))),
      med: (k: string) => cap(f.med.format(at(k))),
      range: (a: string, b: string) => (a === b ? f.range.format(at(a)) : fr.formatRange ? fr.formatRange(at(a), at(b)) : `${f.range.format(at(a))} – ${f.range.format(at(b))}`),
      monthYearCompact: (k: string, cy: number) => cap(compactTitle(locale, {month: 'long', year: 'numeric'}, at(k), undefined, cy)),
      /* the phone toolbar leaves ~90dp for the title at 320dp: short weekday and month wrap to two lines, long ones need three */
      fullCompact: (k: string, cy: number) => cap(compactTitle(locale, {weekday: 'short', day: 'numeric', month: 'short', year: 'numeric'}, at(k), undefined, cy)).replace('.', ''),
      rangeCompact: (a: string, b: string, cy: number) => compactTitle(locale, {day: 'numeric', month: 'short', year: 'numeric'}, at(a), a === b ? undefined : at(b), cy),
      wdNames: (ws: number) => Array.from({length: 7}, (_, i) => f.wd.format(new Date(Date.UTC(2023, 0, 1 + ((i + ws) % 7), 12))).replace('.', '')),
    };
  }, [locale, tz, hour12]);
}
type Fmt = ReturnType<typeof useFormat>;

/** When an event happens, as the time first and the date second: a time grid shows the time right after
    the title, so the name says it there too. A timed event across days carries its dates in the time. */
function whenParts(o: Occ, fmt: Fmt, S: Strings): {time: string; date: string} {
  const last = CC.addDays(o.endKey, -1);
  if (o.allDay) return {time: str(S, 'allDay'), date: o.startKey === last ? fmt.full(o.startKey) : fmt.range(o.startKey, last)};
  return o.startKey === last
    ? {time: `${fmt.time(o.startMs)} – ${fmt.time(o.endMs)}`, date: fmt.full(o.startKey)}
    : {time: `${fmt.med(o.startKey)} ${fmt.time(o.startMs)} – ${fmt.med(last)} ${fmt.time(o.endMs)}`, date: ''};
}
/** The details sheet's "when" line: date first, then time. */
function whenText(o: Occ, fmt: Fmt, S: Strings) {
  const {time, date} = whenParts(o, fmt, S);
  return date ? `${date} · ${time}` : time;
}
const titleOf = (o: Occ, S: Strings) => (o.busyOnly ? str(S, 'busy') : (o.title || str(S, 'untitled')));
/** The spoken name of an event, word for word the web's `ariaFor`: title, time, date, place, calendar, status (a word, never colour alone).
    `shown` is the text the view draws on the event, in its order: the name starts with it (WCAG 2.5.3). */
function spokenFor(o: Occ, fmt: Fmt, S: Strings, calName?: string, shown: string[] = []) {
  const {time, date} = whenParts(o, fmt, S);
  const parts = [titleOf(o, S), time, date];
  if (o.location && !o.busyOnly) parts.push(o.location);
  if (calName) parts.push(calName);
  if (o.status === 'tentative') parts.push(str(S, 'tentative'));
  if (o.status === 'cancelled') parts.push(str(S, 'cancelled'));
  if (o.recurringId != null || o.rrule) parts.push(str(S, 'recurring'));
  if (o.editable === false) parts.push(str(S, 'readOnly'));
  return eventName(shown, parts, time);
}

/* ── reduced motion: the seam's hook when it has one, AccessibilityInfo otherwise ─────────────── */
type A11yInfo = {isReduceMotionEnabled?: () => Promise<boolean>; addEventListener?: (e: string, f: (v: boolean) => void) => {remove?: () => void}};
const seam = RN as unknown as {useReducedMotion?: () => boolean; AccessibilityInfo?: A11yInfo};
function useReducedMotionFallback(): boolean {
  const [on, setOn] = React.useState(false);
  React.useEffect(() => {
    const ai = seam.AccessibilityInfo;
    if (!ai || typeof ai.addEventListener !== 'function') return undefined;
    ai.isReduceMotionEnabled?.().then(setOn).catch(() => undefined);
    const sub = ai.addEventListener('reduceMotionChanged', setOn);
    return () => sub?.remove?.();
  }, []);
  return on;
}
/* Chosen once per module, so the hook order never changes between renders. */
const useOsReducedMotion = typeof seam.useReducedMotion === 'function' ? seam.useReducedMotion : useReducedMotionFallback;

/* ── constants ───────────────────────────────────────────────────────────────────────────────── */
const ROLES = ['primary', 'secondary', 'tertiary', 'error'];
/* A calendar with no colour takes a ROLE, not a hex: the web cycles a hex palette, which here would be
   the one literal colour in the component. Roles flow with the theme and the dark scheme. */
const DEFAULT_ROLES = ['primary', 'tertiary', 'secondary'];
const TARGET = 48;
const MIN_EVENT_W = 52;
/* the menu of the events folded into "+N": wide enough for `GroupedMenu`, and as tall as `Menu` before it scrolls */
const FOLD_MENU_W = 240;
const FOLD_MENU_H = 320;
/* `useModalFocus` acts on a document only: on a device the folded menu moves the screen reader itself */
const screenReader = {findNodeHandle, setAccessibilityFocus: (tag: number) => AccessibilityInfo.setAccessibilityFocus(tag)};
let idSeq = 0;
const newId = () => `n${Date.now().toString(36)}${(idSeq++).toString(36)}`;
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

type PressState = {pressed: boolean; hovered?: boolean; focused?: boolean};
/* react-native-web forwards these to the DOM; RN's own types do not declare them. Cast once, here. */
type WebPressExtras = {dataSet?: Record<string, string>; tabIndex?: number; onKeyDown?: (e: KeyEvent) => void; 'aria-current'?: string | undefined; 'aria-pressed'?: boolean; 'aria-checked'?: boolean};
type KeyEvent = {target?: unknown; key: string; altKey?: boolean; shiftKey?: boolean; ctrlKey?: boolean; metaKey?: boolean; repeat?: boolean; preventDefault: () => void; stopPropagation?: () => void};
const web = (p: WebPressExtras) => p as Record<string, unknown>;

/** A press event, as far as `pressPoint` reads it. */
type PressAt = {nativeEvent: {locationX?: number; locationY?: number; clientX?: number; clientY?: number}; currentTarget?: unknown};
/* Where a press landed inside the pressed view. Native sends locationX/Y. On the web, onPress receives the click
   MouseEvent, which has neither, so a tap on an empty slot read 0 and always created the event at midnight: measure
   the pointer against the pressed element instead. */
function pressPoint(e: PressAt): {x: number; y: number} {
  const n = e.nativeEvent;
  if (n.locationX != null && n.locationY != null) return {x: n.locationX, y: n.locationY};
  const r = (e.currentTarget as {getBoundingClientRect?: () => {left: number; top: number}} | undefined)?.getBoundingClientRect?.();
  return r && n.clientX != null && n.clientY != null ? {x: n.clientX - r.left, y: n.clientY - r.top} : {x: n.locationX ?? 0, y: n.locationY ?? 0};
}
type Focusable = {focus?: () => void} | null;

export function Calendar(props: CalendarProps) {
  const {
    events: eventsProp, defaultEvents, onEventsChange, onEventCreate, onEventChange, onEventDelete, onEventClick, onBeforeEventChange, loadEvents,
    calendars: calendarsProp, resources = [], view: viewProp, defaultView = 'week', onViewChange, date: dateProp, defaultDate, onDateChange, onRangeChange,
    locale = DEFAULT_LOCALE, rtl: rtlProp, timeZone, secondaryTimeZone, weekStart, firstDayOfWeek, days: nDays = 3, hideWeekends = false, showWeekNumbers = true,
    businessHours = {days: [1, 2, 3, 4, 5], start: 9, end: 18}, slotMinutes = 15, defaultDuration = 60, hourHeight: hourHeightProp = 48, minEventHeight = TARGET, scrollToHour = 8,
    holidays, readOnly = false, sidebar = true, fab = true, height = 720, density = 'comfortable', hour12, strings, labels, renderEvent,
    now: nowProp, reducedMotion, autoFocus, className, style, testID,
    views: viewsProp, showEventDetails = true, searchable = true, eventActions, onEventAction,
    selectedDate, onDaySelect, isDayDisabled, dayDescription,
  } = props;
  const theme = useTheme();
  const {colors, shape, typescale, elevation} = theme;
  const mode: 'light' | 'dark' = theme.mode === 'dark' ? 'dark' : 'light';
  const tz = timeZone || Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
  const pt = /^pt/i.test(locale);
  const S = React.useMemo(() => {
    const base = {...CAL_STRINGS[pt ? 'pt-BR' : 'en'], ...NATIVE_STRINGS[pt ? 'pt-BR' : 'en']};
    return fillDayNames(mergeLabels(base, labels, strings), base) as Strings;
  }, [pt, labels, strings]);
  const ws = React.useMemo(() => {
    const given = weekStart ?? firstDayOfWeek;
    if (given != null) return ((Math.trunc(given) % 7) + 7) % 7;
    try {
      const L = new Intl.Locale(locale) as Intl.Locale & {weekInfo?: {firstDay: number}; getWeekInfo?: () => {firstDay: number}};
      const fd = L.weekInfo?.firstDay ?? L.getWeekInfo?.().firstDay;
      if (fd) return fd % 7;
    } catch { /* older engines */ }
    return /^(pt|en-US|en-CA|ja|he)/.test(locale) ? 0 : 1;
  }, [weekStart, firstDayOfWeek, locale]);
  const fmt = useFormat(locale, tz, hour12);
  const osReduced = useOsReducedMotion();
  const still = reducedMotion ?? osReduced;
  /* ONE direction for every consumer (chevrons, swipe, slide animation, arrow keys). The `rtl` prop wins; otherwise the computed
     `direction` of the root element (a `dir="rtl"` page without the React Native flag mirrors the component too); the flag is the
     fallback where there is no DOM (native, server rendering) or before the first mount. The root is read when it mounts and again
     on every layout pass, so a direction flipped after mount is picked up the next time the component is laid out; setState with
     an equal value bails out, so reading again is free. */
  const rootNode = React.useRef<unknown>(null);
  const [domRtl, setDomRtl] = React.useState<boolean | undefined>(undefined);
  const readDirection = React.useCallback(() => { const d = elementDirection(rootNode.current); setDomRtl(d === undefined ? undefined : d === 'rtl'); }, []);
  const rootRef = React.useCallback((node: unknown) => { rootNode.current = node; if (node) readDirection(); }, [readDirection]);
  const rtl = rtlProp ?? domRtl ?? I18nManager.isRTL;

  /* clock */
  const [nowS, setNowS] = React.useState(() => Date.now());
  React.useEffect(() => { if (nowProp != null) return undefined; const t = setInterval(() => setNowS(Date.now()), 30000); return () => clearInterval(t); }, [nowProp]);
  const nowMs = nowProp ?? nowS;
  const today = CC.keyOf(nowMs, tz);

  /* width → size class. `onLayout` replaces the web's ResizeObserver; the first paint uses the window. */
  const [width, setWidth] = React.useState(() => Dimensions.get('window')?.width || 1200);
  const size = sizeClass(width) as 'compact' | 'medium' | 'expanded';

  /* view + date, controlled or not */
  const [viewS, setViewS] = React.useState<CalendarView>(defaultView);
  const [dateS, setDateS] = React.useState(() => defaultDate || today);
  const choice = VC.chooseViews({views: viewsProp, current: viewProp ?? viewS, compact: size === 'compact', hasResources: resources.length > 0});
  const {view, effView} = choice;
  const date = dateProp ?? dateS;
  const setView = React.useCallback((v: CalendarView) => { if (viewProp == null) setViewS(v); onViewChange?.(v); }, [viewProp, onViewChange]);
  const setDate = React.useCallback((k: string) => { if (dateProp == null) setDateS(k); onDateChange?.(k); }, [dateProp, onDateChange]);
  const [hourHeight, setHourHeight] = React.useState(clamp(hourHeightProp, 24, 144));
  const viewOpts = {weekStart: ws, days: size === 'compact' ? Math.min(nDays, 3) : nDays, hideWeekends};

  /* events: controlled, uncontrolled, or lazily loaded */
  const controlled = eventsProp != null;
  const [evS, setEvS] = React.useState<CalendarEvent[]>(() => defaultEvents || []);
  const rawEvents = controlled ? eventsProp! : evS;
  const rawRef = React.useRef(rawEvents);
  rawRef.current = rawEvents;
  const P = React.useMemo(() => CC.prepare(rawEvents, tz), [rawEvents, tz]);

  /* calendars */
  const calendars = React.useMemo(() => {
    if (calendarsProp && calendarsProp.length) return calendarsProp.map((c, i) => ({...c, color: c.color || DEFAULT_ROLES[i % DEFAULT_ROLES.length] || 'primary'}));
    const ids = [...new Set(rawEvents.map((e) => e.calendarId).filter((x) => x != null))] as Array<string | number>;
    return ids.map((id, i) => ({id, name: String(id), color: DEFAULT_ROLES[i % DEFAULT_ROLES.length] || 'primary'}));
  }, [calendarsProp, rawEvents]);
  const calMap = React.useMemo(() => Object.fromEntries(calendars.map((c) => [String(c.id), c])) as Record<string, {id: string | number; name: string; color: string}>, [calendars]);
  const [hidden, setHidden] = React.useState<Set<string>>(() => new Set());
  const colorCache = React.useRef(new Map<string, {bg: string; fg: string; accent: string; past: string}>());
  const colorsFor = React.useCallback((o: CalendarEvent) => {
    const c = String(o.color || (o.calendarId != null ? calMap[String(o.calendarId)]?.color : '') || 'primary');
    const id = c + mode + colors.surface;
    let r = colorCache.current.get(id);
    if (r) return r;
    const cs = colors as Record<string, string>;
    let base: {bg: string; fg: string; accent: string};
    if (ROLES.includes(c)) {
      const cap = c.charAt(0).toUpperCase() + c.slice(1);
      base = {bg: cs[c + 'Container'] ?? '', fg: cs['on' + cap + 'Container'] ?? '', accent: cs[c] ?? ''};
    } else base = CC.eventColors(c, mode);
    let past = base.bg;
    try { past = CC.mix(base.bg, colors.surface, 0.45); } catch { /* not a hex: keep the fill */ }
    r = {...base, past};
    colorCache.current.set(id, r);
    return r;
  }, [calMap, mode, colors]);

  /* search */
  const [query, setQuery] = React.useState('');
  const [searchOpenS, setSearchOpen] = React.useState(false);
  /* turned off mid-search, neither the field nor its filter may stay behind */
  const searchOpen = searchable && searchOpenS;
  const activeQuery = searchable ? query : '';
  const visible = React.useCallback((o: Occ) => !hidden.has(String(o.calendarId)) && (!activeQuery || CC.matchQuery(o, activeQuery, calMap)), [hidden, activeQuery, calMap]);

  /* the visible window */
  const keys = React.useMemo(() => {
    if (effView === 'list') return [CC.addDays(date, -365), CC.addDays(date, 365)];
    if (effView === 'timeline') return [date];
    return CC.viewDays(effView, date, viewOpts);
  }, [effView, date, viewOpts.weekStart, viewOpts.days, hideWeekends]); // eslint-disable-line react-hooks/exhaustive-deps
  /* `viewDays` never returns an empty list; the anchor date stands in for the type's sake. */
  const firstKey = keys[0] ?? date;
  const lastKey = keys[keys.length - 1] ?? date;
  const fromMs = CC.dayStart(firstKey, tz);
  const toMs = CC.dayStart(CC.addDays(lastKey, 1), tz);
  const idx = React.useMemo(() => CC.rangeIndex(P, fromMs, toMs, tz), [P, fromMs, toMs, tz]);
  React.useEffect(() => { onRangeChange?.({view: effView, start: firstKey, end: lastKey, startMs: fromMs, endMs: toMs}); }, [effView, firstKey, lastKey]); // eslint-disable-line react-hooks/exhaustive-deps

  /* lazy loading by range, cached, neighbours prefetched — the web's algorithm */
  const [loading, setLoading] = React.useState(false);
  const loadedRanges = React.useRef(new Set<string>());
  React.useEffect(() => {
    if (!loadEvents) return;
    const want: Array<[string, string]> = [[firstKey, lastKey], [CC.shiftDate(effView, firstKey, -1, viewOpts), CC.addDays(firstKey, -1)], [CC.addDays(lastKey, 1), CC.shiftDate(effView, lastKey, 1, viewOpts)]];
    want.forEach(([a, b], i) => {
      const id = a + '/' + b;
      if (loadedRanges.current.has(id)) return;
      loadedRanges.current.add(id);
      if (i === 0) setLoading(true);
      Promise.resolve(loadEvents({start: a, end: b, startMs: CC.dayStart(a, tz), endMs: CC.dayStart(CC.addDays(b, 1), tz)})).then((list) => {
        if (!list || !list.length) return;
        const merge = (prev: CalendarEvent[]) => { const ids = new Set(prev.map((e) => String(e.id))); const add = list.filter((e) => !ids.has(String(e.id))); return add.length ? prev.concat(add) : prev; };
        if (controlled) onEventsChange?.(merge(rawRef.current), {ops: [], label: 'load'}); else setEvS(merge);
      }).catch(() => loadedRanges.current.delete(id)).finally(() => { if (i === 0) setLoading(false); });
    });
  }, [loadEvents, firstKey, lastKey]); // eslint-disable-line react-hooks/exhaustive-deps

  /* holidays */
  const holidayMap = React.useMemo(() => {
    const kind = holidays === undefined ? (/^pt-BR/i.test(locale) ? 'BR' : null) : holidays;
    if (!kind) return null;
    if (kind instanceof Map) return kind;
    const m = new Map<string, {name: string; type?: string}>();
    for (let y = +firstKey.slice(0, 4); y <= +lastKey.slice(0, 4); y++) for (const [k, v] of CC.holidaysBR(y)) if (v.type !== 'observance') m.set(k, v);
    return m;
  }, [holidays, locale, firstKey, lastKey]);

  /* live region + snackbar */
  const [said, setSaid] = React.useState('');
  const announce = React.useCallback((t: string) => { setSaid(''); setTimeout(() => setSaid(t), 30); }, []);
  const [snack, setSnack] = React.useState<{label: string; undo?: boolean; ms?: number} | null>(null);

  /* selection and surfaces */
  const [selected, setSelected] = React.useState<string | null>(null);
  const [openOccS, setOpenOcc] = React.useState<Occ | null>(null);
  const openOcc = showEventDetails ? openOccS : null;
  const [quick, setQuick] = React.useState<{startMs: number; endMs: number; allDay: boolean; resourceId?: string | number | undefined} | null>(null);
  const [quickText, setQuickText] = React.useState('');
  const [scopeAsk, setScopeAsk] = React.useState<{kind: 'edit' | 'delete'; occ: Occ; patch?: Partial<CalendarEvent>; label?: string; said?: string | undefined} | null>(null);
  const returnFocus = React.useRef<Focusable>(null);
  /* Behind a sheet the snackbar would cover its actions, so it waits. Its timer waits too, and starts again in full when
     the sheet closes: an Undo nobody could see must not run out. */
  const snackHidden = !!(quick || scopeAsk || openOcc);
  React.useEffect(() => {
    if (!snack || snackHidden) return undefined;
    const t = setTimeout(() => setSnack(null), snack.ms || 6000);
    return () => clearTimeout(t);
  }, [snack, snackHidden]);

  /* ── mutations: the web's apply / undo / rollback, unchanged in behaviour ── */
  const undoStack = React.useRef<Array<{ops: CalendarOp[]; inverse: CalendarOp[]; label: string}>>([]);
  const apply = React.useCallback((ops: CalendarOp[], label: string, opt: {silent?: boolean; announce?: string | undefined} = {}) => {
    if (!ops || !ops.length) return;
    const {next, inverse} = CC.applyOps(rawRef.current, ops);
    rawRef.current = next;
    if (!controlled) setEvS(next);
    onEventsChange?.(next, {ops, label});
    const prev = new Map(inverse.filter((o): o is {op: 'put'; event: CalendarEvent} => o.op === 'put').map((o) => [String(o.event.id), o.event]));
    const calls = ops.map((o) => {
      try {
        if (o.op === 'put') return prev.has(String(o.event.id)) ? onEventChange?.(o.event, {previous: prev.get(String(o.event.id))!, label}) : onEventCreate?.(o.event);
        return onEventDelete?.(prev.get(String(o.id)) || {id: o.id, start: 0});
      } catch (e) { return Promise.reject(e); }
    });
    if (!opt.silent) { undoStack.current.push({ops, inverse, label}); if (undoStack.current.length > 100) undoStack.current.shift(); }
    setSnack(opt.silent ? {label} : {label, undo: true});
    if (opt.announce) announce(opt.announce);
    Promise.all(calls.map((c) => Promise.resolve(c))).catch(() => {
      const back = CC.applyOps(rawRef.current, inverse);
      rawRef.current = back.next;
      if (!controlled) setEvS(back.next);
      onEventsChange?.(back.next, {ops: inverse, label: 'rollback'});
      if (!opt.silent) undoStack.current.pop();
      setSnack({label: str(S, 'reverted'), ms: 8000});
      announce(str(S, 'reverted'));
    });
  }, [controlled, onEventsChange, onEventChange, onEventCreate, onEventDelete, announce, S]);
  const undo = React.useCallback(() => { const u = undoStack.current.pop(); if (!u) return; apply(u.inverse, str(S, 'undone'), {silent: true, announce: str(S, 'undone')}); }, [apply, S]);

  const canEdit = (o: Occ | null) => !readOnly && !!o && o.editable !== false && !o.busyOnly;
  const patchTimes = React.useCallback((o: Occ, s: number, e: number): Partial<CalendarEvent> => (o.allDay
    ? {start: CC.keyOf(s, tz), end: CC.keyOf(e, tz) > CC.keyOf(s, tz) ? CC.keyOf(e, tz) : CC.addDays(CC.keyOf(s, tz), 1)}
    : {start: new Date(s).toISOString(), end: new Date(e).toISOString()}), [tz]);
  const commitEdit = React.useCallback(async (o: Occ, patch: Partial<CalendarEvent>, scope: Scope, label: string, said_?: string) => {
    if (onBeforeEventChange) {
      let ok: boolean | void = true;
      try { ok = await onBeforeEventChange({event: o, patch, scope}); } catch { ok = false; }
      if (ok === false) { announce(str(S, 'reverted')); return; }
    }
    apply(CC.editOccurrence(rawRef.current, o, patch, scope, tz), label, {announce: said_});
  }, [apply, onBeforeEventChange, tz, announce, S]);
  const isRecurring = (o: Occ) => o.recurringId != null || o.recurringEventId != null;
  const requestEdit = (o: Occ, patch: Partial<CalendarEvent>, label: string, said_?: string) => {
    if (!canEdit(o)) return;
    if (isRecurring(o)) setScopeAsk({kind: 'edit', occ: o, patch, label, said: said_});
    else commitEdit(o, patch, 'this', label, said_);
  };
  const requestDelete = (o: Occ) => {
    if (!canEdit(o)) return;
    if (isRecurring(o)) { setScopeAsk({kind: 'delete', occ: o}); return; }
    apply(CC.deleteOccurrence(rawRef.current, o, 'this'), str(S, 'deleted'), {announce: str(S, 'deleted')});
    setOpenOcc(null); setSelected(null);
  };
  const resolveScope = (scope: Scope) => {
    const a = scopeAsk;
    setScopeAsk(null);
    if (!a) return;
    if (a.kind === 'delete') { apply(CC.deleteOccurrence(rawRef.current, a.occ, scope), str(S, 'deleted'), {announce: str(S, 'deleted')}); setOpenOcc(null); setSelected(null); }
    else commitEdit(a.occ, a.patch || {}, scope, a.label || str(S, 'moved'), a.said);
  };
  const duplicate = (o: Occ) => {
    const raw = {...CC.rawOf(o)};
    delete raw.recurringEventId; delete raw.rrule; delete raw.exdates;
    apply([{op: 'put', event: {...raw, id: newId(), ...patchTimes(o, o.startMs, o.endMs)}}], str(S, 'duplicated'), {announce: str(S, 'duplicated')});
  };
  const createEvent = (ev: Omit<CalendarEvent, 'id'>) => {
    const firstShown = calendars.find((c) => !hidden.has(String(c.id)));
    const e = {id: newId(), calendarId: firstShown?.id ?? calendars[0]?.id, ...ev} as CalendarEvent;
    apply([{op: 'put', event: e}], str(S, 'created'), {announce: S.announceCreate(String(e.title || str(S, 'untitled')), '')});
    return e;
  };
  /** Keyboard and screen-reader edits share one path: minutes (or days, all-day) by `slotMinutes`. */
  const nudge = (o: Occ, kind: 'move' | 'resize', steps: number, unit: 'slot' | 'day' = 'slot') => {
    if (!canEdit(o)) return;
    const d = unit === 'day' || o.allDay ? steps * 86400000 : steps * slotMinutes * 60000;
    if (kind === 'move') {
      const s = o.startMs + d; const e = o.endMs + d;
      requestEdit(o, patchTimes(o, s, e), str(S, 'moved'), S.announceMove(o.title || str(S, 'untitled'), `${fmt.med(CC.keyOf(s, tz))} ${o.allDay ? '' : fmt.time(s)}`.trim()));
    } else {
      const e = Math.max(o.startMs + (o.allDay ? 86400000 : slotMinutes * 60000), o.endMs + d);
      requestEdit(o, patchTimes(o, o.startMs, e), str(S, 'resized'), S.announceResize(o.title || str(S, 'untitled'), o.allDay ? fmt.med(CC.addDays(CC.keyOf(e, tz), -1)) : fmt.time(e)));
    }
  };

  const openEvent = (o: Occ, from?: Focusable) => {
    setSelected(o.key);
    onEventClick?.(o);
    if (!showEventDetails) return;
    returnFocus.current = from ?? null;
    setOpenOcc(o);
  };
  const closeDetails = () => { setOpenOcc(null); const r = returnFocus.current; returnFocus.current = null; setTimeout(() => r?.focus?.(), 0); };
  /* ── the consumer's actions on an event (#396) ── */
  const actionsOf = (o: Occ) => eventActions?.(o) ?? [];
  const hintId = React.useId();
  /* one event's actions, or those of the events a month day folds into "+N" (#450) */
  type Fold = {day: string; keys: string[]; cell: HTMLElement | null; back?: () => Focusable | undefined};
  /* `anchor` is what the menu was placed against (web), kept to place it again once it is drawn */
  type Anchor = {at: {left: number; top: number; width: number; height: number}; box: {width: number; height: number}};
  const [menu, setMenu] = React.useState<({left: number; top: number; open: boolean; anchor?: Anchor} & ({occ: Occ; node?: HTMLElement; fold?: undefined} | {occ?: undefined; fold: Fold})) | null>(null);
  const [hint, setHint] = React.useState(false);
  /* what an event target adds: nothing when it has neither built-in nor consumer actions */
  const actionProps = (o: Occ, own?: A11yAction[], onOwn?: (name: string) => void, from?: () => Focusable): Record<string, unknown> => {
    const list = actionsOf(o);
    if (!own && !list.length) return {};
    return {
      accessibilityActions: EA.mergeActions(own ?? [{name: 'activate'}], list),
      onAccessibilityAction: (e: {nativeEvent: {actionName: string}}) => {
        const n = e.nativeEvent.actionName;
        const theirs = EA.consumerName(n, actionsOf(o));
        if (theirs != null) onEventAction?.(o, theirs);
        else if (n === 'activate') openEvent(o, from?.());
        else onOwn?.(n);
      },
      ...(list.length && Platform.OS === 'web' ? {dataSet: {eventKey: o.key, eventId: String(o.id)}, 'aria-keyshortcuts': 'Shift+F10', 'aria-describedby': hintId} : null),
    };
  };
  /* The menu remembers which event, not the object: `events` may change while it is open. */
  const current = (key: string) => idx.all.find((o) => o.key === key && visible(o));
  const currentRef = React.useRef(current); currentRef.current = current;
  const menuOcc = menu?.occ ? current(menu.occ.key) : undefined;
  const foldGroups = (keys: string[], native: boolean) => EA.foldGroups(keys.flatMap((key) => {
    const o = current(key);
    return o ? [{key, heading: `${titleOf(o, S)}, ${whenParts(o, fmt, S).time}`, actions: actionsOf(o)}] : [];
  }), native);
  const menuGroups = menu?.fold ? foldGroups(menu.fold.keys, Platform.OS !== 'web') : [];
  const menuGone = menu?.fold ? !menuGroups.length : !menuOcc || !actionsOf(menuOcc).length;
  React.useEffect(() => {
    if (!menu?.open || !menuGone) return;
    closeMenu();
    const {occ, fold} = menu;
    /* an event left with no actions is no longer marked as one `refocus` can find: it is the node that was pressed */
    const stayed = menuOcc && !menu.fold ? menu.node : undefined;
    setTimeout(() => (fold ? refocusCell(fold.cell) : stayed ? refocusCell(stayed) : refocus(occ)), 0); // what opened it may not take focus back
  }, [menu?.open, menuGone]); // eslint-disable-line react-hooks/exhaustive-deps
  /* web: a sync can remove the "+N" the menu opened from while other events keep the menu open. However it is then
     closed, focus has no chip to go back to */
  React.useEffect(() => {
    const cell = menu?.fold?.cell;
    if (Platform.OS !== 'web' || !menu || menu.open || !cell || cell.isConnected) return;
    setTimeout(() => refocusCell(cell), 0);
  }, [menu?.open]); // eslint-disable-line react-hooks/exhaustive-deps
  /* what the menu opens from: an event, or a day with folded actions */
  const foldTitle = React.useRef<React.ComponentRef<typeof Text>>(null);
  React.useEffect(() => {
    if (Platform.OS === 'web' || !menu?.open || !menu.fold) return undefined;
    const t = setTimeout(() => moveFocus(Platform.OS, foldTitle.current, screenReader), 100); // once it is drawn
    return () => clearTimeout(t);
  }, [menu?.open, menu?.fold]);
  /* web: the focused event or action left the menu (a sync), and focus fell to the page */
  const menuShown = menu?.fold ? menuGroups.map((g) => [g.key, ...g.items.map((i) => i.key)].join('\t')).join('\n')
    : menuOcc ? actionsOf(menuOcc).map((a) => a.name).join('\t') : '';
  React.useEffect(() => {
    if (Platform.OS !== 'web' || !menu?.open || !menuShown) return;
    const at = document.activeElement;
    if (at && at !== document.body) return;
    const box = (rootNode.current as HTMLElement | null)?.querySelector<HTMLElement>('[data-event-menu]');
    (box?.querySelector<HTMLElement>('[role="menuitem"]:not([aria-disabled="true"])') ?? box?.querySelector<HTMLElement>('[role="menuitem"]'))?.focus();
  }, [menuShown]); // eslint-disable-line react-hooks/exhaustive-deps
  const eventNode = (target: unknown) => (target as HTMLElement | null)?.closest?.('[data-event-key], [data-fold-keys]') as HTMLElement | null | undefined;
  /* web only: a device's screen reader reads the custom actions, so nothing there opens a menu */
  const openMenu = (target: unknown): boolean => {
    const el = eventNode(target);
    const host = rootNode.current as HTMLElement | null;
    if (!el || !host) return false;
    const at = el.getBoundingClientRect(); const box = host.getBoundingClientRect();
    const anchor = {at: {left: at.left - box.left, top: at.top - box.top, width: at.width, height: at.height}, box: {width: box.width, height: box.height}};
    const place = (rows: number, width?: number) => ({anchor, ...EA.menuPosition(anchor.at, anchor.box, rows, rtl, width)});
    const keys = el.dataset.foldKeys ? (JSON.parse(el.dataset.foldKeys) as string[]) : null;
    const occ = keys ? undefined : idx.all.find((o) => o.key === el.dataset.eventKey);
    if (!keys && !occ) return false;
    el.focus(); // the menu hands focus back to whatever had it, and a right click may not have focused the event
    if (occ) setMenu({occ, node: el, open: true, ...place(actionsOf(occ).length)});
    else if (keys) {
      /* a heading takes about a row of its own */
      const rows = foldGroups(keys, false).reduce((n, g) => n + g.items.length + 1, 0);
      setMenu({fold: {day: el.dataset.foldDay ?? '', keys, cell: el}, open: true, ...place(rows, FOLD_MENU_W)});
    }
    return true;
  };
  const openMenuRef = React.useRef(openMenu); openMenuRef.current = openMenu;
  /* Wrapped labels make the drawn menu taller than its rows. Only `top` follows: moving `left` would change how the
     labels wrap, and so the height again. */
  const placeDrawnMenu = (height: number) => setMenu((m) => {
    if (!m?.open || !m.anchor || !height) return m;
    const {top} = EA.menuPosition(m.anchor.at, m.anchor.box, 0, rtl, undefined, height);
    return top === m.top ? m : {...m, top};
  });
  const closeMenu = () => {
    /* back to the day before an action runs, so what the action opens takes the screen reader from there */
    if (Platform.OS !== 'web' && menu?.open && menu.fold) moveFocus(Platform.OS, menu.fold.back?.() ?? todayBtn.current, screenReader);
    setMenu((m) => (m ? {...m, open: false} : m));
  };
  /* An action may redraw its event elsewhere, or remove it. Only focus that fell to the page, or is left in the
     closing menu, is moved: a dialog the action opened keeps it. */
  const focusLost = () => {
    if (Platform.OS !== 'web') return false; // a device has no `document`, and its screen reader keeps its own place
    const at = document.activeElement;
    return !at || at === document.body || !!at.closest('[data-event-menu]');
  };
  const refocus = (o: Occ) => {
    const host = rootNode.current as HTMLElement | null;
    if (!host || !focusLost()) return;
    const nodes = Array.from(host.querySelectorAll<HTMLElement>('[data-event-key]'));
    const node = nodes.find((n) => n.dataset.eventKey === o.key) ?? nodes.find((n) => n.dataset.eventId === String(o.id));
    (node ?? todayBtn.current)?.focus?.();
  };
  /* a day with folded actions keeps the focus, even when the action unfolds its event */
  const refocusCell = (cell: HTMLElement | null) => {
    if (!focusLost()) return;
    if (cell?.isConnected) cell.focus();
    /* gone, or (a month chip that lost its actions) no longer focusable */
    if (focusLost()) (todayBtn.current as HTMLElement | null)?.focus?.();
  };
  const chooseAction = (name: string, key = menu?.occ?.key) => {
    const o = key === undefined ? undefined : menu?.occ ?? current(key);
    const fold = menu?.fold;
    closeMenu();
    /* after the menu has handed focus back, so a dialog opened by the action returns it to the event */
    if (o) setTimeout(() => {
      const now = currentRef.current(o.key);
      if (now && actionsOf(now).some((a) => a.name === name && !a.disabled)) onEventAction?.(now, name);
      setTimeout(() => (fold ? refocusCell(fold.cell) : refocus(o)), 0);
    }, 0);
  };
  /* what a month day or a time grid "+N" adds when its folded events have actions; its press is unchanged */
  const foldProps = (day: string, folded: Occ[], press: () => void, from: () => Focusable | undefined): Record<string, unknown> => {
    const keys = folded.filter((o) => actionsOf(o).length).map((o) => o.key);
    if (!keys.length) return {};
    if (Platform.OS === 'web') return {dataSet: {foldDay: day, foldKeys: JSON.stringify(keys)}, 'aria-keyshortcuts': 'Shift+F10', 'aria-describedby': hintId};
    return {
      accessibilityActions: [{name: 'activate'}, {name: 'eventActions', label: str(S, 'eventActions')}],
      onAccessibilityAction: (e: {nativeEvent: {actionName: string}}) => {
        if (e.nativeEvent.actionName === 'activate') press();
        else if (e.nativeEvent.actionName === 'eventActions') setMenu({fold: {day, keys, cell: null, back: from}, open: true, left: Math.max(8, (width - FOLD_MENU_W) / 2), top: 64});
      },
    };
  };
  React.useEffect(() => {
    const host = rootNode.current as HTMLElement | null;
    if (Platform.OS !== 'web' || !host?.addEventListener) return undefined;
    /* native listeners: a Pressable keeps React's `contextmenu` to itself */
    /* Chrome on Windows sends `contextmenu` for the Menu key on keyup, when focus is already in the event menu */
    const onContext = (e: Event) => { if (openMenuRef.current(e.target) || (e.target as HTMLElement).closest?.('[data-event-menu]')) e.preventDefault(); };
    /* a sighted keyboard user sees the shortcut while such an event has focus */
    const onFocusIn = (e: Event) => {
      const t = e.target as HTMLElement;
      /* the menu focuses its first item without scrolling, and that item may be below the fold */
      if (t.closest('[data-event-menu]')) t.scrollIntoView?.({block: 'nearest'});
      setHint(eventNode(t) === t && t.matches(':focus-visible'));
    };
    const onFocusOut = () => setHint(false);
    /* a press outside the calendar never reaches the menu's backdrop; the path also holds under a shadow root */
    const onPressOutside = (e: Event) => { if (!e.composedPath().includes(host)) closeMenu(); };
    /* a press on a heading or the menu's padding leaves focus on the item, where Escape is heard */
    const onMenuDown = (e: Event) => { const t = e.target as HTMLElement; if (t.closest('[role="menu"]') && !t.closest('[role="menuitem"]')) e.preventDefault(); };
    const onKey = () => { keyInput.current = true; };
    const onPointer = () => { keyInput.current = false; };
    host.addEventListener('keydown', onKey, true);
    host.addEventListener('pointerdown', onPointer, true);
    host.addEventListener('mousedown', onMenuDown);
    document.addEventListener('pointerdown', onPressOutside, true);
    host.addEventListener('contextmenu', onContext);
    host.addEventListener('focusin', onFocusIn);
    host.addEventListener('focusout', onFocusOut);
    return () => { host.removeEventListener('keydown', onKey, true); host.removeEventListener('pointerdown', onPointer, true); host.removeEventListener('mousedown', onMenuDown); document.removeEventListener('pointerdown', onPressOutside, true); host.removeEventListener('contextmenu', onContext); host.removeEventListener('focusin', onFocusIn); host.removeEventListener('focusout', onFocusOut); };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const openQuick = (startMs: number, endMs: number, allDay = false, resourceId?: string | number) => {
    if (readOnly) return;
    setQuickText('');
    setQuick({startMs, endMs, allDay, resourceId});
  };
  const openQuickDefault = () => {
    const base = keys.includes(today) || effView === 'list' || effView === 'timeline' ? today : (effView === 'day' || effView === 'days' ? date : keys[0] ?? date);
    let s = base === today ? Math.ceil(nowMs / (slotMinutes * 60000)) * slotMinutes * 60000 : CC.dayStart(base, tz) + scrollToHour * 3600000;
    if (effView === 'timeline' && date !== today) s = CC.dayStart(date, tz) + scrollToHour * 3600000;
    openQuick(s, s + defaultDuration * 60000);
  };
  const submitQuick = () => {
    if (!quick) return;
    const text = quickText.trim();
    const parsed = text ? CC.parseQuick(text, nowMs, tz, {untitled: str(S, 'untitled'), defaultMinutes: defaultDuration}) : null;
    const title = parsed?.title || text || str(S, 'untitled');
    let ev: Omit<CalendarEvent, 'id'>;
    if (parsed && (parsed.hasDate || parsed.hasTime)) {
      ev = parsed.allDay ? {title, allDay: true, start: parsed.startKey, end: parsed.endKey} : {title, start: new Date(parsed.startMs!).toISOString(), end: new Date(parsed.endMs!).toISOString()};
    } else {
      ev = quick.allDay ? {title, allDay: true, start: CC.keyOf(quick.startMs, tz), end: CC.addDays(CC.keyOf(quick.startMs, tz), 1)} : {title, start: new Date(quick.startMs).toISOString(), end: new Date(quick.endMs).toISOString()};
    }
    if (parsed?.location) ev.location = parsed.location;
    if (quick.resourceId != null) ev.resourceId = quick.resourceId;
    createEvent(ev);
    setQuick(null);
  };

  /* ── navigation ── */
  const go = (n: number) => setDate(CC.shiftDate(effView, date, n, viewOpts));
  const goToday = () => setDate(today);
  /* Pressing a day, a "+N" (`fold`) or a month title opens a listed view that shows it; with none, only the date moves. */
  const dayTarget = (k: string, fold?: boolean): CalendarView | undefined => VC.dayTarget({from: effView, fold: !!fold, compact: size === 'compact', allows: choice.allows, shows: (v: CalendarView) => {
    const drawn = CC.viewDays(v, k, viewOpts);
    /* `days` is as wide as the week when it is asked for that many */
    return drawn.includes(k) && ((effView !== 'week' && effView !== 'workweek') || drawn.length < keys.length);
  }});
  /* Web: the view that opens takes away what was pressed. The day it was is remembered, to give the focus a place. */
  const focusDay = React.useRef<string | null>(null);
  /* whether the last input was a key: a key press brings the restored focus into view, a pointer press does not scroll */
  const keyInput = React.useRef(false);
  const keyPressed = React.useRef(false);
  /* one render after every such press, so a view the app keeps does not leave the day remembered for a later render */
  const [, setDayPresses] = React.useState(0);
  const rememberFocus = (k: string) => {
    const host = rootNode.current as HTMLElement | null;
    if (Platform.OS === 'web' && host?.contains(document.activeElement)) { focusDay.current = k; keyPressed.current = keyInput.current; setDayPresses((n) => n + 1); }
  };
  const openDay = (k: string, fold?: boolean) => {
    const v = dayTarget(k, fold);
    if (v) rememberFocus(k);
    setDate(k);
    if (v) setView(v);
  };
  /* a "+N" or a day header is named for what its press does: opens the list, opens a day, or only moves the date */
  const dayName = (k: string, fold?: boolean) => {
    const v = dayTarget(k, fold);
    return (v === 'list' ? S.dayList : v ? S.dayView : S.dayGo)(fmt.full(k));
  };
  /* only focus that fell to the page is moved; without a node it goes to Today, as after an event action */
  const restoreFocus = (node: Focusable) => {
    focusDay.current = null;
    const at = document.activeElement;
    if (at && at !== document.body) return;
    const to = (node ?? todayBtn.current) as HTMLElement | null;
    if (!to?.focus) return;
    /* a pointer press must not scroll the page to where the focus goes; after a key press it has to be seen */
    to.focus({preventScroll: true});
    if (keyPressed.current) to.scrollIntoView?.({block: 'nearest', inline: 'nearest'});
    /* a key still held from the press must not press the new place too */
    const held = new AbortController();
    to.addEventListener('keydown', (e) => { if (e.repeat && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); e.stopPropagation(); } }, {signal: held.signal});
    for (const end of ['keyup', 'blur']) to.addEventListener(end, () => held.abort(), {signal: held.signal});
  };
  const openMonth = (k: string) => {
    if (choice.allows('month')) { rememberFocus(k); setDate(k); setView('month'); return; }
    /* a month that starts on a weekend still opens where only the weekdays are shown */
    let weekdayKey = k;
    while ([0, 6].includes(CC.weekday(weekdayKey))) weekdayKey = CC.addDays(weekdayKey, 1);
    openDay(!dayTarget(k) && dayTarget(weekdayKey) ? weekdayKey : k);
  };

  /* motion: a short slide in the direction of travel, none when motion is reduced */
  const slide = React.useRef(new Animated.Value(0)).current;
  const fade = React.useRef(new Animated.Value(1)).current;
  /* Only a change moves: a mount has nothing to come from, and hydration does not know the preference yet. A layout that
     crosses the compact width is not a change either, whatever it redraws (a week, or the first listed view, as three
     days). */
  const compact = size === 'compact';
  const shown = React.useRef({effView, date, compact});
  React.useEffect(() => {
    const from = shown.current;
    shown.current = {effView, date, compact};
    if (from.date === date && (from.compact !== compact || from.effView === effView)) return;
    /* A week, month or year stays drawn while the date moves inside it. The other views draw from the date itself. Both
       ends are read with today's options, so a changed week start is not taken for a move. */
    const period = (d: string) => effView === 'month' ? d.slice(0, 7) : effView === 'year' ? d.slice(0, 4)
      : effView === 'week' || effView === 'workweek' ? CC.viewDays(effView, d, viewOpts)[0] : d;
    if (from.effView === effView && period(from.date) === period(date)) return;
    if (still) { slide.setValue(0); fade.setValue(1); return; }
    /* The way the dates moved, whoever moved them; another view is not a move along them. */
    const dir = from.effView !== effView || from.date === date ? 0 : date > from.date ? 1 : -1;
    slide.setValue(dir * (rtl ? -24 : 24)); fade.setValue(dir ? 0.4 : 0.6);
    const native = Platform.OS !== 'web';
    Animated.parallel([
      Animated.timing(slide, {toValue: 0, duration: theme.motion?.duration?.medium2 ?? 300, easing: ARRIVE, useNativeDriver: native}),
      Animated.timing(fade, {toValue: 1, duration: theme.motion?.duration?.medium2 ?? 300, easing: ARRIVE, useNativeDriver: native}),
    ]).start();
  }, [effView, date, compact]); // eslint-disable-line react-hooks/exhaustive-deps
  /* Reduced motion turned on while a change is still moving: put it to rest. */
  React.useEffect(() => {
    if (still) { slide.setValue(0); fade.setValue(1); }
  }, [still, slide, fade]);

  /* keyboard shortcuts on the web (react-native-web forwards onKeyDown); the inputs own their keys */
  const todayBtn = React.useRef<Focusable>(null);
  const onRootKey = (e: KeyEvent) => {
    /* the calendar's shortcuts stay quiet while the event menu is open */
    if (menu?.open) return;
    if (!quick && !scopeAsk && !openOcc && EA.isMenuKey(e) && openMenu(e.target)) { e.preventDefault(); e.stopPropagation?.(); return; }
    if (quick || searchOpen || scopeAsk || e.ctrlKey || e.metaKey || e.altKey) {
      if (e.key === 'Escape') { setQuick(null); setScopeAsk(null); if (searchOpen) { setSearchOpen(false); setQuery(''); } }
      if ((e.ctrlKey || e.metaKey) && (e.key === 'z' || e.key === 'Z') && !quick && !searchOpen) { e.preventDefault(); undo(); }
      return;
    }
    const k = e.key;
    const map: Record<string, CalendarView> = {d: 'day', w: 'week', m: 'month', y: 'year', l: 'list', r: 'timeline'};
    const target = map[k.toLowerCase()];
    if (target && choice.allows(target)) { setView(target); return; }
    if (k === 't' || k === 'T') { goToday(); return; }
    /* the month grid handles its own PageUp/PageDown (and stops them); J/K move the period in every view */
    if (k === 'j' || k === 'J' || k === 'PageDown') { e.preventDefault(); go(1); return; }
    if (k === 'k' || k === 'K' || k === 'PageUp') { e.preventDefault(); go(-1); return; }
    if ((k === 'c' || k === 'C') && !readOnly) { e.preventDefault(); openQuickDefault(); return; }
    if (k === '/' && searchable) { e.preventDefault(); setSearchOpen(true); return; }
    if (k === 'Escape') { if (openOcc) closeDetails(); return; }
    if (k === '+' || k === '=') setHourHeight((h) => clamp(h + 12, 24, 144));
    if (k === '-') setHourHeight((h) => clamp(h - 12, 24, 144));
  };
  React.useEffect(() => { if (autoFocus) setTimeout(() => todayBtn.current?.focus?.(), 0); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  React.useEffect(() => { if (focusDay.current && effView !== 'list') restoreFocus(null); });

  /* ── title ── */
  const title = (() => {
    if (effView === 'month') return fmt.monthYear(date);
    if (effView === 'year') return date.slice(0, 4);
    if (effView === 'day' || effView === 'timeline') return fmt.full(date);
    if (effView === 'list') return fmt.monthYear(date);
    return fmt.range(firstKey, lastKey);
  })();
  /* a phone has no room for the year when it is this year; the full date stays in the screen-reader label.
     The title is formatted again without its year option, never cut as text, so every locale keeps its grammar. */
  const shownTitle = size === 'compact' ? (() => {
    const cy = Number(today.slice(0, 4));
    const out = effView === 'month' || effView === 'list' ? fmt.monthYearCompact(date, cy)
      : effView === 'day' || effView === 'timeline' ? fmt.fullCompact(date, cy)
      : effView === 'year' ? title : fmt.rangeCompact(firstKey, lastKey, cy);
    return out.replace(/ – /g, '\u00a0–\u00a0');
  })() : title;
  const fabShown = fab && !readOnly;

  const showSidebar = sidebar && size === 'expanded';
  const SIDEBAR_W = 256;
  const shared: Shared = {
    S, fmt, tz, today, nowMs, idx, visible, colorsFor, calMap, selected, density, holidayMap, renderEvent, readOnly, locale, rtl, fabShown,
    canEdit, openEvent, actionProps, foldProps, hasActions: (o: Occ) => actionsOf(o).length > 0, openQuick, openDay, opensView: (k: string) => !!dayTarget(k, true), dayName, nudge, requestDelete, setSelected, slotMinutes, defaultDuration, size,
    /* the width a view draws in: the component's, less the sidebar beside it */
    width: width - (showSidebar ? SIDEBAR_W : 0),
    inset: bottomInset(fabShown),
  };
  /* swipe to the previous / next period on touch widths; the timeline scrolls sideways itself */
  const goRef = React.useRef(go); goRef.current = go;
  /* A browser still clicks what a drag started and ended on, in the task of the release; a day of the grey weeks is
     also in the next month's grid. That click is not a pick. */
  const justSwiped = React.useRef(false);
  const rtlRef = React.useRef(rtl); rtlRef.current = rtl;
  const swipe = React.useMemo(() => PanResponder.create({
    onMoveShouldSetPanResponder: (_e: unknown, g: {dx: number; dy: number}) => Math.abs(g.dx) > 16 && Math.abs(g.dx) > 2 * Math.abs(g.dy),
    onPanResponderRelease: (_e: unknown, g: {dx: number; dy: number}) => { const d = swipeDirection(g.dx, g.dy, rtlRef.current); if (d) { justSwiped.current = true; setTimeout(() => { justSwiped.current = false; }, 0); goRef.current(d); } },
  }), []);
  const canSwipe = size !== 'expanded' && effView !== 'timeline' && effView !== 'year';
  const pickView = (show: CalendarView) => {
    /* on a phone "3 days" already stands for the week: pressing it again keeps the week */
    if (show === 'days' && effView === 'days') return;
    const o = choice.options.find((x) => x.show === show);
    if (o) setView(o.value);
  };
  const viewLabel = (v: CalendarView) => (v === 'days' ? `${viewOpts.days} ${str(S, 'days')}` : str(S, v));
  const heightStyle = (typeof height === 'number' ? {height} : {height}) as {height: number};

  return (
    <View
      ref={rootRef}
      testID={testID}
      onLayout={(e: {nativeEvent: {layout: {width: number}}}) => { readDirection(); const w = Math.round(e.nativeEvent.layout.width); if (w && w !== width) setWidth(w); }}
      accessibilityLabel={props.accessibilityLabel || props['aria-label']}
      {...web({onKeyDown: onRootKey})}
      {...(className ? {className} : null)}
      style={[styles.root, heightStyle, {backgroundColor: colors.surface, borderRadius: shape.large}, style]}>
      {/* toolbar */}
      <View style={[styles.toolbar, {borderBottomColor: colors.outlineVariant}]}>
        {size === 'compact' ? (
          <Pressable ref={(n: unknown) => { todayBtn.current = n as Focusable; }} onPress={goToday} accessibilityRole="button" accessibilityLabel={`${str(S, 'today')}, ${fmt.full(today)}`}
            style={[styles.target, {width: 48, alignItems: 'center'}]}>
            {({pressed, hovered, focused}: PressState) => (
              <View style={[styles.todayIcon, {borderRadius: shape.full, backgroundColor: 'transparent'}]}>
                <StateLayer color={colors.primary} radius={shape.full} pressed={pressed} hovered={hovered} focused={focused} />
                <Icon name="today" size={24} color={colors.primary} />
              </View>
            )}
          </Pressable>
        ) : (
        <Pressable ref={(n: unknown) => { todayBtn.current = n as Focusable; }} onPress={goToday} accessibilityRole="button" accessibilityLabel={`${str(S, 'today')}, ${fmt.full(today)}`}
          style={styles.target}>
          {({pressed, hovered, focused}: PressState) => (
            <View style={[styles.todayBtn, {borderColor: colors.outline, borderRadius: shape.full, backgroundColor: 'transparent'}]}>
              <StateLayer color={colors.primary} radius={shape.full} pressed={pressed} hovered={hovered} focused={focused} />
              <Text style={[typescale.labelLarge, {color: colors.primary}]}>{str(S, 'today')}</Text>
            </View>
          )}
        </Pressable>
        )}
        <IconButton size={48} icon={<Icon name={chevronNames(rtl).prev} size={24} />} accessibilityLabel={str(S, 'prev')} onPress={() => go(-1)} />
        <IconButton size={48} icon={<Icon name={chevronNames(rtl).next} size={24} />} accessibilityLabel={str(S, 'next')} onPress={() => go(1)} />
        <Text accessibilityRole="header" accessibilityLiveRegion="polite" accessibilityLabel={title} numberOfLines={size === 'compact' ? 2 : 1}
          style={[size === 'compact' ? typescale.titleMedium : typescale.titleLarge, {flex: 1, minWidth: 0, color: colors.onSurface, marginStart: 4}]}>{shownTitle}</Text>
        {loading ? (size === 'compact'
          ? <Icon name="sync" size={20} color={colors.onSurfaceVariant} accessibilityLabel={str(S, 'loadingLabel')} />
          : <Text style={[typescale.labelSmall, {color: colors.onSurfaceVariant}]}>{str(S, 'loading')}</Text>) : null}
        {size !== 'compact' && ['day', 'days', 'week', 'workweek'].includes(effView) ? (
          <>
            <IconButton size={48} icon={<Icon name="remove" size={24} />} accessibilityLabel={str(S, 'zoomOut')} disabled={hourHeight <= 24} onPress={() => setHourHeight((h) => clamp(h - 12, 24, 144))} />
            <IconButton size={48} icon={<Icon name="add" size={24} />} accessibilityLabel={str(S, 'zoomIn')} disabled={hourHeight >= 144} onPress={() => setHourHeight((h) => clamp(h + 12, 24, 144))} />
          </>
        ) : null}
        {searchable ? <IconButton size={48} icon={<Icon name="search" size={24} />} selected={searchOpen || !!query} accessibilityLabel={str(S, 'search')} onPress={() => setSearchOpen((o) => !o)} /> : null}
      </View>
      {searchOpen ? (
        <View style={[styles.searchRow, {backgroundColor: colors.surfaceContainerHigh, borderRadius: shape.full}]}>
          <Icon name="search" size={20} color={colors.onSurfaceVariant} />
          <TextInput value={query} onChangeText={setQuery} placeholder={str(S, 'search')} placeholderTextColor={colors.onSurfaceVariant} autoFocus
            accessibilityLabel={str(S, 'search')} returnKeyType="search" onSubmitEditing={() => { if (query && choice.allows('list')) setView('list'); }}
            style={[typescale.bodyLarge, styles.input, {color: colors.onSurface}]} />
          <IconButton size={48} icon={<Icon name="close" size={24} />} accessibilityLabel={str(S, 'closeSearch')} onPress={() => { setSearchOpen(false); setQuery(''); }} />
        </View>
      ) : null}
      {/* view picker: a radio group with one roving stop; scrolls sideways on a phone */}
      {/* one view leaves nothing to pick */}
      {choice.options.length > 1 ? <ViewPicker rtl={rtl} views={choice.options.map((o) => o.show)} view={effView} label={str(S, 'views')} viewLabel={viewLabel} onChange={pickView} /> : null}
      <View style={styles.body}>
        {showSidebar ? (
          <Sidebar {...shared} date={date} setDate={setDate} ws={ws} calendars={calendars} hidden={hidden} setHidden={setHidden} viewKeys={keys} P={P} />
        ) : null}
        <Animated.View {...(canSwipe ? swipe.panHandlers : null)} style={[styles.main, {opacity: fade, transform: [{translateX: slide}]}]}>
          {['day', 'days', 'week', 'workweek'].includes(effView) ? (
            <TimeGrid {...shared} date={date} keys={keys} hourHeight={hourHeight} minEventHeight={minEventHeight} businessHours={businessHours} scrollToHour={scrollToHour}
              showWeekNumbers={showWeekNumbers} secondaryTimeZone={size === 'compact' ? undefined : secondaryTimeZone} />
          ) : effView === 'month' ? (
            <MonthView {...shared} keys={keys} date={date} ws={ws} showWeekNumbers={showWeekNumbers} setDate={setDate}
              selectedDate={selectedDate} onDaySelect={onDaySelect} justSwiped={justSwiped} isDayDisabled={isDayDisabled} dayDescription={dayDescription} />
          ) : effView === 'year' ? (
            <YearView {...shared} date={date} ws={ws} openMonth={openMonth} />
          ) : effView === 'list' ? (
            <ListView {...shared} date={date} query={activeQuery} focusDay={focusDay} restoreFocus={restoreFocus} />
          ) : (
            <TimelineView {...shared} date={date} resources={resources} hourHeight={hourHeight} scrollToHour={scrollToHour} />
          )}
        </Animated.View>
      </View>

      {fab && !readOnly && !quick && !openOcc ? (
        <Pressable onPress={openQuickDefault} accessibilityRole="button" accessibilityLabel={str(S, 'newEvent')}
          style={[styles.fab, elevation.level3, {backgroundColor: colors.primaryContainer, borderRadius: shape.large}]}>
          {({pressed, hovered, focused}: PressState) => (
            <>
              <StateLayer color={colors.onPrimaryContainer} radius={shape.large} pressed={pressed} hovered={hovered} focused={focused} />
              <Icon name="add" size={24} color={colors.onPrimaryContainer} />
            </>
          )}
        </Pressable>
      ) : null}

      {openOcc ? (
        <Details S={S} fmt={fmt} occ={openOcc} colorsFor={colorsFor} calName={openOcc.calendarId != null ? calMap[String(openOcc.calendarId)]?.name : undefined}
          locale={locale} canEdit={canEdit(openOcc)} onClose={closeDetails} onDelete={() => requestDelete(openOcc)} onDuplicate={() => { duplicate(openOcc); closeDetails(); }} />
      ) : null}

      {quick ? (
        <Sheet label={str(S, 'newEvent')} onDismiss={() => setQuick(null)}>
          <Text style={[typescale.titleLarge, {color: colors.onSurface}]}>{str(S, 'newEvent')}</Text>
          <Text style={[typescale.bodyMedium, {color: colors.onSurfaceVariant}]}>
            {quick.allDay ? `${fmt.full(CC.keyOf(quick.startMs, tz))} · ${str(S, 'allDay')}` : `${fmt.full(CC.keyOf(quick.startMs, tz))} · ${fmt.time(quick.startMs)} – ${fmt.time(quick.endMs)}`}
          </Text>
          <View style={[styles.field, {borderColor: colors.outline, borderRadius: shape.extraSmall}]}>
            <TextInput value={quickText} onChangeText={setQuickText} autoFocus placeholder={str(S, 'quickHint')} placeholderTextColor={colors.onSurfaceVariant}
              accessibilityLabel={str(S, 'newEvent')} returnKeyType="done" onSubmitEditing={submitQuick} style={[typescale.bodyLarge, styles.input, {color: colors.onSurface}]} />
          </View>
          <View style={styles.actions}>
            <TextAction label={str(S, 'cancel')} onPress={() => setQuick(null)} />
            <TextAction label={str(S, 'save')} onPress={submitQuick} filled />
          </View>
        </Sheet>
      ) : null}

      {scopeAsk ? (
        <Sheet label={str(S, scopeAsk.kind === 'delete' ? 'scopeDeleteTitle' : 'scopeEditTitle')} onDismiss={() => setScopeAsk(null)}>
          <Text style={[typescale.titleLarge, {color: colors.onSurface}]}>{str(S, scopeAsk.kind === 'delete' ? 'scopeDeleteTitle' : 'scopeEditTitle')}</Text>
          <Text style={[typescale.bodyMedium, {color: colors.onSurfaceVariant}]}>{str(S, scopeAsk.kind === 'delete' ? 'scopeDelete' : 'scopeEdit')}</Text>
          {(['this', 'following', 'all'] as Scope[]).map((sc) => (
            <TextAction key={sc} label={str(S, sc === 'this' ? 'scopeThis' : sc === 'following' ? 'scopeFollowing' : 'scopeAll')} onPress={() => resolveScope(sc)} block />
          ))}
          <View style={styles.actions}><TextAction label={str(S, 'cancel')} onPress={() => setScopeAsk(null)} /></View>
        </Sheet>
      ) : null}

      {/* the event's actions: beside the events, never inside one */}
      {menu ? (
        <View pointerEvents="box-none" style={[StyleSheet.absoluteFill, styles.menuLayer]}>
          {menu.open ? <Pressable testID="event-menu-dismiss" accessible={false} {...web({tabIndex: -1})} onPress={closeMenu} style={StyleSheet.absoluteFill} /> : null}
          <View {...web({dataSet: {eventMenu: ''}})} onAccessibilityEscape={closeMenu} style={{position: 'absolute', left: menu.left, top: menu.top}}
            onLayout={(e: {nativeEvent: {layout: {height: number}}}) => placeDrawnMenu(e.nativeEvent.layout.height)}
            {...web({onKeyDown: (e: KeyEvent) => { if (e.key === 'Tab') { e.preventDefault(); closeMenu(); } }})}>
            {menu.fold ? (
              <ScrollView style={{width: FOLD_MENU_W, maxHeight: FOLD_MENU_H, borderRadius: shape.large}}>
                {Platform.OS !== 'web' && menu.open ? (
                  <Text ref={foldTitle} accessibilityRole="header" style={[typescale.titleSmall, {padding: 12, color: colors.onSurface, backgroundColor: colors.surfaceContainer}]}>{str(S, 'eventActions')}</Text>
                ) : null}
                <GroupedMenu key={[menu.fold.day, ...menu.fold.keys].join(' ')} open={menu.open} groups={menuGroups} onDismiss={closeMenu}
                  onAction={(name, key) => chooseAction(name, key)} labels={{menu: str(S, 'eventActions')}} />
              </ScrollView>
            ) : (
              <Menu key={menu.occ.key} open={menu.open} onDismiss={closeMenu} onSelect={(name) => chooseAction(name)}
                accessibilityLabel={`${str(S, 'eventActions')}: ${titleOf(menuOcc ?? menu.occ, S)}`}
                options={actionsOf(menuOcc ?? menu.occ).map((a) => ({key: a.name, label: a.label, disabled: !!a.disabled}))} />
            )}
          </View>
        </View>
      ) : null}
      {eventActions && Platform.OS === 'web' ? <Text nativeID={hintId} style={styles.srOnly}>{str(S, 'eventActionsHint')}</Text> : null}
      {hint && !menu?.open && !snack ? (
        <View testID="event-actions-hint" aria-hidden pointerEvents="none" style={[styles.hint, {backgroundColor: colors.inverseSurface, borderRadius: shape.extraSmall}]}>
          <Text style={[typescale.bodySmall, {color: colors.inverseOnSurface}]}>{str(S, 'eventActionsHint')}</Text>
        </View>
      ) : null}

      {/* behind a sheet the snackbar would cover its actions; it waits, and so does its timer */}
      {snack && !snackHidden ? (
        <View accessibilityLiveRegion="polite" style={[styles.snack, fabShown ? null : {end: 16}, elevation.level3, {backgroundColor: colors.inverseSurface, borderRadius: shape.extraSmall}]}>
          <Text style={[typescale.bodyMedium, {flex: 1, minWidth: 0, color: colors.inverseOnSurface}]}>{snack.label}</Text>
          {snack.undo ? (
            <Pressable onPress={() => { setSnack(null); undo(); }} accessibilityRole="button" style={[styles.snackAction, {borderRadius: shape.extraSmall}]}>
              {({pressed, hovered, focused}: PressState) => (<>
              <StateLayer color={colors.inversePrimary} radius={shape.extraSmall} pressed={pressed} hovered={hovered} focused={focused} />
              <Text style={[typescale.labelLarge, {color: colors.inversePrimary}]}>{str(S, 'undo')}</Text>
              </>)}
            </Pressable>
          ) : null}
        </View>
      ) : null}
      {/* the polite live region the web keeps for moves, creates and reverts */}
      <Text accessibilityLiveRegion="polite" style={styles.srOnly}>{said}</Text>
    </View>
  );
}

/* ── shared view props ───────────────────────────────────────────────────────────────────────── */
interface Shared {
  S: Strings; fmt: Fmt; tz: string; today: string; nowMs: number; idx: Index; visible: (o: Occ) => boolean;
  colorsFor: (o: CalendarEvent) => {bg: string; fg: string; accent: string; past: string};
  calMap: Record<string, {name: string; color: string}>; selected: string | null; density: 'comfortable' | 'compact';
  holidayMap: Map<string, {name: string; type?: string}> | null; renderEvent?: CalendarProps['renderEvent']; readOnly: boolean; locale: string; rtl: boolean; fabShown: boolean;
  canEdit: (o: Occ | null) => boolean; openEvent: (o: Occ, from?: Focusable) => void; openQuick: (s: number, e: number, allDay?: boolean, resourceId?: string | number) => void;
  openDay: (k: string, fold?: boolean) => void; opensView: (k: string) => boolean; dayName: (k: string, fold?: boolean) => string; nudge: (o: Occ, kind: 'move' | 'resize', steps: number, unit?: 'slot' | 'day') => void; requestDelete: (o: Occ) => void;
  actionProps: (o: Occ, own?: A11yAction[], onOwn?: (name: string) => void, from?: () => Focusable) => Record<string, unknown>; foldProps: (day: string, folded: Occ[], press: () => void, from: () => Focusable | undefined) => Record<string, unknown>; hasActions: (o: Occ) => boolean;
  setSelected: (k: string | null) => void; inset: number; slotMinutes: number; defaultDuration: number; width: number; size: 'compact' | 'medium' | 'expanded';
}

/* ── small pieces ────────────────────────────────────────────────────────────────────────────── */
function ViewPicker({rtl, views, view, label, viewLabel, onChange}: {rtl: boolean; views: CalendarView[]; view: CalendarView; label: string; viewLabel: (v: CalendarView) => string; onChange: (v: CalendarView) => void}) {
  const {colors, shape, typescale} = useTheme();
  const refs = React.useRef<Focusable[]>([]);
  const at = Math.max(0, views.indexOf(view));
  const onKey = (i: number) => (e: KeyEvent) => {
    const d = arrowStep(e.key, rtl);
    if (!d) return;
    e.preventDefault(); e.stopPropagation?.();
    const n = (i + d + views.length) % views.length;
    const next = views[n];
    if (next) onChange(next);
    setTimeout(() => refs.current[n]?.focus?.(), 0);
  };
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.viewScroll} contentContainerStyle={styles.viewRow}
      accessibilityRole={'radiogroup' as never} accessibilityLabel={label}>
      {views.map((v, i) => {
        const on = v === view;
        return (
          <Pressable key={v} ref={(n: unknown) => { refs.current[i] = n as Focusable; }} onPress={() => onChange(v)} accessibilityRole="radio" accessibilityState={{checked: on}}
            accessibilityLabel={viewLabel(v)} {...web({tabIndex: i === at ? 0 : -1, onKeyDown: onKey(i), 'aria-checked': on})}
            style={styles.target}>
            {({pressed, hovered, focused}: PressState) => (
              <View style={[styles.chip, {borderRadius: shape.small, borderColor: on ? 'transparent' : colors.outlineVariant,
                backgroundColor: on ? colors.secondaryContainer : 'transparent'}]}>
                <StateLayer color={on ? colors.onSecondaryContainer : colors.onSurface} radius={shape.small} pressed={pressed} hovered={hovered} focused={focused} />
                {on ? <Icon name="check" size={18} color={colors.onSecondaryContainer} /> : null}
                <Text style={[typescale.labelLarge, {color: on ? colors.onSecondaryContainer : colors.onSurfaceVariant}]}>{viewLabel(v)}</Text>
              </View>
            )}
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

function TextAction({label, onPress, filled, block}: {label: string; onPress: () => void; filled?: boolean; block?: boolean}) {
  const {colors, shape, typescale} = useTheme();
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label} style={[styles.target, block ? {alignSelf: 'stretch'} : null]}>
      {({pressed, hovered, focused}: PressState) => (
        <View style={[styles.action, block ? {justifyContent: 'flex-start'} : null,
          {borderRadius: shape.full, backgroundColor: filled ? colors.primary : 'transparent'}]}>
          <StateLayer color={filled ? colors.onPrimary : colors.primary} radius={shape.full} pressed={pressed} hovered={hovered} focused={focused} />
          <Text style={[typescale.labelLarge, {color: filled ? colors.onPrimary : colors.primary}]}>{label}</Text>
        </View>
      )}
    </Pressable>
  );
}

/** A modal surface inside the calendar: scrim + bottom sheet. Esc and the scrim dismiss it. */
function Sheet({label, onDismiss, children}: {label: string; onDismiss: () => void; children: React.ReactNode}) {
  const {colors, shape, elevation} = useTheme();
  return (
    <View style={StyleSheet.absoluteFill}>
      <Pressable onPress={onDismiss} accessible={false} style={[StyleSheet.absoluteFill, {backgroundColor: colors.scrim, opacity: 0.32}]} />
      <View accessibilityViewIsModal accessibilityRole={'dialog' as never} accessibilityLabel={label}
        style={[styles.sheet, elevation.level1, {backgroundColor: colors.surfaceContainerLow, borderTopLeftRadius: shape.extraLarge, borderTopRightRadius: shape.extraLarge}]}>
        <View style={[styles.handle, {backgroundColor: colors.onSurfaceVariant}]} />
        {/* long titles, descriptions and large font scales scroll inside the sheet instead of being cut off */}
        <ScrollView style={{flexShrink: 1}} contentContainerStyle={styles.sheetBody} showsVerticalScrollIndicator={false}>{children}</ScrollView>
      </View>
    </View>
  );
}

function Details({S, fmt, occ, colorsFor, calName, locale, canEdit, onClose, onDelete, onDuplicate}: {
  S: Strings; fmt: Fmt; occ: Occ; colorsFor: Shared['colorsFor']; calName?: string | undefined; locale: string; canEdit: boolean; onClose: () => void; onDelete: () => void; onDuplicate: () => void;
}) {
  const {colors, typescale, shape} = useTheme();
  const c = colorsFor(occ);
  const rr = occ.rrule ? CC.describeRRule(occ.rrule, locale) : null;
  const status = occ.status && occ.status !== 'confirmed' ? str(S, occ.status) : null;
  return (
    <Sheet label={occ.busyOnly ? str(S, 'busy') : (occ.title || str(S, 'untitled'))} onDismiss={onClose}>
      <View style={styles.detailsHead}>
        <View style={{width: 16, height: 16, marginTop: 6, borderRadius: shape.extraSmall, backgroundColor: c.accent}} />
        <Text accessibilityRole="header" style={[typescale.headlineSmall, {flex: 1, minWidth: 0, color: colors.onSurface, textDecorationLine: occ.status === 'cancelled' ? 'line-through' : 'none'}]}>
          {occ.busyOnly ? str(S, 'busy') : (occ.title || str(S, 'untitled'))}
        </Text>
        <IconButton icon={<Icon name="close" />} accessibilityLabel={str(S, 'close')} onPress={onClose} />
      </View>
      <Line icon="schedule" text={whenText(occ, fmt, S)} />
      {rr ? <Line icon="event_repeat" text={rr} /> : null}
      {occ.location && !occ.busyOnly ? <Line icon="person_pin_circle" text={occ.location} /> : null}
      {calName ? <Line icon="calendar_month" text={calName} /> : null}
      {status ? <Line icon="info" text={status} /> : null}
      {occ.editable === false ? <Line icon="lock" text={str(S, 'readOnly')} /> : null}
      {occ.description && !occ.busyOnly ? <Text style={[typescale.bodyMedium, {color: colors.onSurfaceVariant}]}>{String(occ.description)}</Text> : null}
      {canEdit ? (
        <View style={styles.actions}>
          <TextAction label={str(S, 'duplicate')} onPress={onDuplicate} />
          <TextAction label={str(S, 'delete')} onPress={onDelete} />
        </View>
      ) : null}
    </Sheet>
  );
}
function Line({icon, text}: {icon: string; text: string}) {
  const {colors, typescale} = useTheme();
  return (
    <View style={styles.line}>
      <Icon name={icon} size={20} color={colors.onSurfaceVariant} />
      <Text style={[typescale.bodyMedium, {flex: 1, minWidth: 0, color: colors.onSurface}]}>{text}</Text>
    </View>
  );
}

/* ── an event in a time grid ─────────────────────────────────────────────────────────────────── */
/* A space between two Texts drawn side by side or stacked. Without it the visible text a name-in-label check reads
   runs the words together ("Team standup9:00 AM"), and the accessible name "Team standup, 9:00 AM – 9:30 AM" does
   not contain "standup9" (axe label-content-name-mismatch, WCAG 2.5.3, #209). Absolute, so it takes no room and
   joins no flex gap; it is not announced because the button carries its own name. Same fix as NavigationBar. */
function WordGap() {
  return <Text style={styles.wordGap}>{' '}</Text>;
}

function EventBlock({o, sh, box, past, short, twoLines, onKey, register, tab}: {
  o: Occ; sh: Shared; box: {top: number; left: number; width: number; height: number; cut: number}; past: boolean; short: boolean; twoLines: boolean;
  onKey: (e: KeyEvent) => void; register: (n: Focusable) => void; tab: boolean;
}) {
  const {colors, typescale, shape} = useTheme();
  const {S, fmt, colorsFor, calMap, selected, canEdit, openEvent, actionProps, nudge, requestDelete, renderEvent} = sh;
  const c = colorsFor(o);
  const on = selected === o.key;
  const ref = React.useRef<Focusable>(null);
  const editable = canEdit(o);
  /* The border of a selected or tentative event already sets it apart, and its bottom side is part of that outline. */
  const cut = on || o.status === 'tentative' ? 0 : box.cut;
  const actions = editable ? [
    {name: 'activate'}, {name: 'moveLater', label: str(S, 'moveLater')}, {name: 'moveEarlier', label: str(S, 'moveEarlier')},
    {name: 'longer', label: str(S, 'longer')}, {name: 'shorter', label: str(S, 'shorter')}, {name: 'delete', label: str(S, 'delete')},
  ] : [{name: 'activate'}];
  const title = o.busyOnly ? str(S, 'busy') : (o.title || str(S, 'untitled'));
  return (
    <Pressable
      ref={(n: unknown) => { ref.current = n as Focusable; register(n as Focusable); }}
      onPress={() => openEvent(o, ref.current)}
      accessibilityRole="button"
      accessibilityLabel={spokenFor(o, fmt, S, o.calendarId != null ? calMap[String(o.calendarId)]?.name : undefined, renderEvent ? [] : o.allDay ? [title] : [title, fmt.time(o.startMs)])}
      accessibilityState={{selected: on}}
      {...actionProps(o, actions, (n) => {
        if (n === 'moveLater') nudge(o, 'move', 1);
        else if (n === 'moveEarlier') nudge(o, 'move', -1);
        else if (n === 'longer') nudge(o, 'resize', 1);
        else if (n === 'shorter') nudge(o, 'resize', -1);
        else if (n === 'delete') requestDelete(o);
      }, () => ref.current)}
      {...web({tabIndex: tab ? 0 : -1, onKeyDown: onKey, 'aria-pressed': on})}
      style={[styles.event, {
        top: box.top, height: box.height, left: box.left, width: box.width,
        backgroundColor: past ? c.past : c.bg,
        borderRadius: on ? shape.large : shape.small,
        borderStartColor: c.accent, borderStartWidth: 4,
        borderColor: on ? colors.primary : o.status === 'tentative' ? c.accent : 'transparent',
        borderWidth: on ? 2 : o.status === 'tentative' ? 1 : 0,
        borderStyle: o.status === 'tentative' && !on ? 'dashed' : 'solid',
        /* A line of surface at the bottom: the gap to the next event. The padding gives the text its room back. */
        ...(cut ? {borderBottomWidth: cut, borderBottomColor: colors.surface, paddingBottom: Math.max(0, styles.event.paddingVertical - cut)} : null),
      }]}>
      {({pressed, hovered, focused}: PressState) => {
        const layer = <StateLayer color={c.fg} radius={on ? shape.large : shape.small} pressed={pressed} hovered={hovered} focused={focused} />;
        /* a consumer's content may be opaque, so the layer and its focus ring go after it */
        if (renderEvent) return <>{renderEvent(o, {short})}{layer}</>;
        return (<>
        {layer}
        <View style={short ? styles.eventRow : null}>
          <Text numberOfLines={short || !twoLines ? 1 : 2} style={[typescale.labelLarge, {color: c.fg, flexShrink: 1, textDecorationLine: o.status === 'cancelled' ? 'line-through' : 'none'}]}>
            {o.editable === false ? <Icon name="lock" size={12} color={c.fg} /> : null}{title}
          </Text>
          {!o.allDay ? <WordGap /> : null}
          {!o.allDay ? <Text style={[typescale.labelSmall, {color: c.fg, marginStart: short ? 4 : 0, flexShrink: 0}]}>{fmt.time(o.startMs)}</Text> : null}
        </View>
        </>);
      }}
    </Pressable>
  );
}

/* One tab stop for a group of day buttons that are not a grid of their own tab stops (week headers, year days, the mini
 * month): the arrows move inside it. `next` answers the day a key moves to, or undefined for a key it does not use. Such a
 * key may still change the period (J, K, PageUp and PageDown reach the calendar) and take the focused day off the screen:
 * the focus then goes to `match` of that day, or else to the same position among the new days. */
function useDayStops(keys: string[], preferred: string, next: (from: string, key: string) => string | undefined, match?: (from: string) => string) {
  const [focusKey, setFocusKey] = React.useState(preferred);
  // eslint-disable-next-line react-hooks/set-state-in-effect -- arrow keys also move this state, so it is not derived; the focus effects below run after this one and expect that order
  React.useEffect(() => { setFocusKey(preferred); }, [preferred]);
  const tabKey = keys.includes(focusKey) ? focusKey : preferred;
  const refs = React.useRef<Record<string, Focusable>>({});
  /* a key may move to a day that is only drawn by the next render */
  const pending = React.useRef<string | null>(null);
  /* the day that had the focus when a key was left to the calendar; moving the focus elsewhere forgets it */
  const held = React.useRef<{k: string; at: number} | null>(null);
  React.useEffect(() => {
    const was = held.current;
    if (!was || keys.includes(was.k)) return;
    held.current = null;
    if (document.activeElement && document.activeElement !== document.body) return;
    const same = match?.(was.k);
    const to = same && keys.includes(same) ? same : keys[Math.min(was.at, keys.length - 1)];
    if (to) { setFocusKey(to); pending.current = to; }
  });
  React.useEffect(() => {
    const node = pending.current ? refs.current[pending.current] : null;
    if (node) { pending.current = null; node.focus?.(); }
  });
  return (k: string) => ({
    ref: (n: unknown) => { refs.current[k] = n as Focusable; },
    onFocus: () => setFocusKey(k),
    onBlur: () => { held.current = null; },
    ...web({tabIndex: k === tabKey ? 0 : -1, onKeyDown: (e: KeyEvent) => {
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      const to = next(k, e.key);
      held.current = to === undefined ? {k, at: keys.indexOf(k)} : null;
      if (to === undefined) return;
      /* the calendar's own PageUp/PageDown would move the period as well */
      e.preventDefault(); e.stopPropagation?.();
      if (to === k) return;
      setFocusKey(to);
      pending.current = to;
    }}),
  });
}

/* The day a key moves to in a month-shaped grid, as in the month view: arrows by day and week, Home/End to the week's
 * edges, PageUp/PageDown by month. */
function gridDay(from: string, key: string, rtl: boolean, ws: number): string | undefined {
  const step = ({ArrowLeft: arrowStep('ArrowLeft', rtl), ArrowRight: arrowStep('ArrowRight', rtl), ArrowUp: -7, ArrowDown: 7} as Record<string, number>)[key];
  if (step) return CC.addDays(from, step);
  const wd = (CC.weekday(from) - ws + 7) % 7;
  if (key === 'Home') return CC.addDays(from, -wd);
  if (key === 'End') return CC.addDays(from, 6 - wd);
  if (key === 'PageUp' || key === 'PageDown') return CC.shiftDate('month', from, key === 'PageUp' ? -1 : 1);
  return undefined;
}

/* ── day / N days / week / work week ─────────────────────────────────────────────────────────── */
function TimeGrid(props: Shared & {date: string; keys: string[]; hourHeight: number; minEventHeight: number; businessHours: {days: number[]; start: number; end: number}; scrollToHour: number; showWeekNumbers: boolean; secondaryTimeZone?: string | undefined}) {
  const sh = props;
  const {S, fmt, tz, today, nowMs, idx, visible, keys, hourHeight: zoomHeight, minEventHeight, businessHours, scrollToHour, showWeekNumbers, secondaryTimeZone, holidayMap, width, size, readOnly, openQuick, openDay, opensView, dayName, slotMinutes, defaultDuration, nudge, requestDelete, openEvent} = props;
  const {colors, typescale, shape} = useTheme();
  const {fontScale} = useWindowDimensions();
  const headStop = useDayStops(keys, keys.includes(props.date) ? props.date : keys.includes(today) ? today : keys[0] ?? today, (from, key) => {
    const at = keys.indexOf(from);
    if (key === 'Home') return keys[0];
    if (key === 'End') return keys[keys.length - 1];
    if (key === 'ArrowLeft' || key === 'ArrowRight') return keys[at + arrowStep(key, props.rtl)] ?? from;
    return undefined;
  });
  /* everything the grid places by time uses this, the zoom level grown with the text */
  const hourHeight = SZ.scaledHourHeight(zoomHeight, fontScale);
  const gutter = (size === 'compact' ? 48 : 56) + (secondaryTimeZone ? 48 : 0);
  const colW = Math.max(40, (width - gutter) / keys.length);
  /* The web's caps (3 in a week, 4 in three days, 8 in a day), tightened by the width a column really has:
     an event narrower than MIN_EVENT_W is a sliver nobody can read or hit. */
  const maxCols = Math.max(1, Math.min(keys.length >= 7 ? 3 : keys.length >= 3 ? 4 : 8, Math.floor((colW - 4) / MIN_EVENT_W)));
  const moreW = (colW - 4) / maxCols - 2;
  const scroller = React.useRef<{scrollTo?: (o: {y: number; animated?: boolean}) => void} | null>(null);
  const startHour = keys.includes(today) ? Math.max(0, CC.zoned(nowMs, tz).h - 1) : scrollToHour;
  /* Scrolled once the content has a size: a scrollTo issued before layout is clamped to whatever height the
     content had then (the grid reopened from the picker landed at 2:00 instead of 9:00). */
  const placed = React.useRef('');
  const scrollToStart = () => scroller.current?.scrollTo?.({y: Math.max(0, startHour * hourHeight - 12), animated: false});
  const place = () => { const id = keys[0] + '/' + hourHeight; if (placed.current !== id) { placed.current = id; scrollToStart(); } };
  React.useEffect(() => { scrollToStart(); }, [keys[0], hourHeight]); // eslint-disable-line react-hooks/exhaustive-deps

  /* all-day and multi-day bars */
  const allDay = CC.queryKeys(idx, keys).filter((o) => visible(o) && (o.allDay || o.endMs - o.startMs >= 86400000));
  const bars = CC.layoutBars(allDay, keys);
  const lanes = bars.reduce((m, b) => Math.max(m, b.lane + 1), 0);

  /* The shortest block is `minEventHeight`, grown with the font scale, and never less than its title line (labelLarge
     and 2dp padding above and below). The packing uses the same minimum in minutes, so a shorter event drawn taller than
     its time moves beside the next one instead of covering it. The hour grows with the font scale as the blocks do, so
     large text moves no more events aside than the default size does. A cluster that would then need more columns than fit is
     packed again at the title line: stacked shorter blocks can be read and pressed, events folded into "+N" cannot.
     A second title line is drawn only where it leaves the time in the block; the border of a selected event is always
     counted, so selecting never rewraps the title. */
  const {linePx, tallPx, shortBelow, twoLinesFrom} = blockSizes(Number(typescale.labelLarge.lineHeight ?? 20), Number(typescale.labelSmall.lineHeight ?? 16), minEventHeight, fontScale);
  const minutesFor = (px: number) => SZ.slotMinutesFor(px, hourHeight);
  /* timed events per column, folded past `maxCols` into a "+N" that opens the day */
  const cols = keys.map((k) => {
    const s = CC.dayStart(k, tz); const e = CC.dayStart(CC.addDays(k, 1), tz);
    const occs = (idx.byDay.get(k) || []).filter((o) => visible(o) && !o.allDay && o.endMs - o.startMs < 86400000);
    const tall = CC.layoutDay(occs, s, e, minutesFor(tallPx), true);
    const crowded = new Map<number, Occ[]>();
    for (const b of tall) if (b.cols > maxCols) crowded.set(b.cluster, []);
    for (const b of tall) crowded.get(b.cluster)?.push(b.occ);
    const boxes = tall.filter((b) => !crowded.has(b.cluster)).map((b) => ({...b, group: String(b.cluster), minPx: tallPx}));
    for (const [cluster, list] of crowded) for (const b of CC.layoutDay(list, s, e, minutesFor(linePx), true)) boxes.push({...b, group: `${cluster}.${b.cluster}`, minPx: linePx});
    /* back in time order, which the roving focus follows */
    boxes.sort((a, b) => a.top - b.top || a.col - b.col);
    const shown: typeof boxes = []; const folded = new Map<string, {top: number; occs: Occ[]}>();
    for (const b of boxes) {
      if (b.cols > maxCols && b.col >= maxCols - 1) {
        const f = folded.get(b.group); if (f) { f.occs.push(b.occ); f.top = Math.min(f.top, b.top); } else folded.set(b.group, {top: b.top, occs: [b.occ]});
      } else shown.push(b);
    }
    return {k, s, e, shown, folded};
  });
  /* one roving stop across every event of the grid, in reading order */
  const order = cols.flatMap((c) => c.shown.map((b) => b.occ.key + '@' + c.k));
  const [focusId, setFocusId] = React.useState<string | null>(null);
  const tabId = focusId && order.includes(focusId) ? focusId : order[0];
  const refs = React.useRef<Record<string, Focusable>>({});
  const moreRefs = React.useRef<Record<string, Focusable>>({});
  const keyFor = (o: Occ, k: string) => (e: KeyEvent) => {
    const id = o.key + '@' + k;
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openEvent(o, refs.current[id]); return; }
    if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); requestDelete(o); return; }
    if (e.altKey && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) { e.preventDefault(); e.stopPropagation?.(); nudge(o, 'move', e.key === 'ArrowDown' ? 1 : -1); return; }
    if (e.altKey && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) { e.preventDefault(); e.stopPropagation?.(); nudge(o, 'move', (e.key === 'ArrowRight') !== props.rtl ? 1 : -1, 'day'); return; }
    if (e.shiftKey && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) { e.preventDefault(); nudge(o, 'resize', e.key === 'ArrowDown' ? 1 : -1); return; }
    const d = {ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1}[e.key as string];
    if (!d) return;
    e.preventDefault(); e.stopPropagation?.();
    const i = order.indexOf(id); const n = order[clamp(i + d, 0, order.length - 1)];
    if (n === undefined) return;
    setFocusId(n); refs.current[n]?.focus?.();
  };

  const bh = (k: string) => businessHours.days.includes(CC.weekday(k));
  const nowTop = (CC.minutesIntoDay(nowMs, tz) / 60) * hourHeight;
  const hours = Array.from({length: 24}, (_, h) => h);
  const barH = 24;

  return (
    <View style={{flex: 1}}>
      {/* day headers */}
      <View style={[styles.row, {borderBottomColor: colors.outlineVariant, borderBottomWidth: StyleSheet.hairlineWidth}]}>
        <View style={{width: gutter, justifyContent: 'flex-end', padding: 4}}>
          {showWeekNumbers ? <Text accessibilityLabel={S.weekNumber(CC.isoWeek(keys[0] ?? today))} style={[typescale.labelSmall, {color: colors.onSurfaceVariant}]}>{`${str(S, 'week_short')}${CC.isoWeek(keys[0] ?? today)}`}</Text> : null}
        </View>
        {keys.map((k) => {
          const isToday = k === today;
          const hol = holidayMap?.get(k);
          return (
            <Pressable key={k} onPress={() => openDay(k)} accessibilityRole="button" accessibilityLabel={`${fmt.wd(k)} ${fmt.dnum(k)}, ${dayName(k)}` + (hol ? `, ${hol.name}` : '')}
              {...headStop(k)} {...(isToday ? web({'aria-current': 'date'}) : null)}
              style={[styles.dayHead, {width: colW, minHeight: TARGET}]}>
              {({pressed, hovered, focused}: PressState) => (
                <>
                  <StateLayer color={colors.onSurface} radius={0} pressed={pressed} hovered={hovered} focused={focused} />
                  {/* The absolute space keeps the weekday and the number apart in the text a label check reads on web ("Mon 9", not
                      "Mon9"), so the visible text is found in the name. Absolute, it takes no width and the centring stays. */}
                  <Text style={[typescale.labelMedium, {color: isToday ? colors.primary : colors.onSurfaceVariant}]}>{fmt.wd(k)}{Platform.OS === 'web' ? <Text style={styles.labelGap}>{' '}</Text> : null}</Text>
                  <View style={[styles.dayNum, {backgroundColor: isToday ? colors.primary : 'transparent'}]}>
                    <Text style={[typescale.titleMedium, {color: isToday ? colors.onPrimary : colors.onSurface}]}>{fmt.dnum(k)}</Text>
                  </View>
                  {hol ? <Text numberOfLines={1} style={[typescale.labelSmall, {color: colors.tertiary}]}>{hol.name}</Text> : null}
                </>
              )}
            </Pressable>
          );
        })}
      </View>
      {/* all-day strip */}
      {lanes ? (
        <View style={[styles.row, {borderBottomColor: colors.outlineVariant, borderBottomWidth: StyleSheet.hairlineWidth}]}>
          <View style={{width: gutter, justifyContent: 'center', paddingHorizontal: 4}}>
            <Text style={[typescale.labelSmall, {color: colors.onSurfaceVariant}]}>{str(S, 'allDay')}</Text>
          </View>
          <View style={{width: colW * keys.length, height: lanes * (barH + 2) + 4}}>
            {bars.map((b) => {
              const c = sh.colorsFor(b.occ);
              return (
                <Pressable key={b.occ.key} onPress={() => openEvent(b.occ)} accessibilityRole="button" {...sh.actionProps(b.occ)}
                  accessibilityLabel={spokenFor(b.occ, fmt, S, b.occ.calendarId != null ? sh.calMap[String(b.occ.calendarId)]?.name : undefined, [titleOf(b.occ, S)])}
                  style={[styles.bar, {top: 2 + b.lane * (barH + 2), height: barH, ...(props.rtl ? {right: b.start * colW + 2} : {left: b.start * colW + 2}), width: b.span * colW - 4, backgroundColor: c.bg, borderRadius: shape.small,
                    borderStartColor: c.accent, borderStartWidth: 4}]}>
                  {({pressed, hovered, focused}: PressState) => (<>
                  <StateLayer color={c.fg} radius={shape.small} pressed={pressed} hovered={hovered} focused={focused} />
                  <Text numberOfLines={1} style={[typescale.labelMedium, {color: c.fg}]}>{b.occ.busyOnly ? str(S, 'busy') : (b.occ.title || str(S, 'untitled'))}</Text>
                  </>)}
                </Pressable>
              );
            })}
          </View>
        </View>
      ) : null}
      {/* the hours */}
      <ScrollView ref={scroller as never} style={{flex: 1}} onContentSizeChange={place} onLayout={place} contentContainerStyle={{flexDirection: 'row', height: 24 * hourHeight + props.inset}}>
        <View style={{width: gutter, flexDirection: 'row'}}>
          {secondaryTimeZone ? (
            <View style={{width: 48}}>
              {hours.map((h) => (
                <Text key={h} style={[typescale.labelSmall, styles.hourLabel, {top: h * hourHeight - 8, color: colors.onSurfaceVariant}]}>
                  {h ? fmt.timeIn(CC.dayStart(keys[0] ?? today, tz) + h * 3600000, secondaryTimeZone) : ''}
                </Text>
              ))}
            </View>
          ) : null}
          <View style={{flex: 1}}>
            {hours.map((h) => (
              <Text key={h} style={[typescale.labelSmall, styles.hourLabel, {top: h * hourHeight - 8, color: colors.onSurfaceVariant}]}>{h ? fmt.hour(h) : ''}</Text>
            ))}
          </View>
        </View>
        {cols.map(({k, s, e, shown, folded}) => (
          <View key={k} style={{width: colW, height: 24 * hourHeight, borderStartColor: colors.outlineVariant, borderStartWidth: StyleSheet.hairlineWidth}}>
            {/* The empty-slot target is a sibling under the events, never their ancestor: a disabled or pressable ancestor
                is what a screen reader would announce them with (#369). A read-only grid has none. */}
            {readOnly ? null : (
              <Pressable accessible={false} {...web({tabIndex: -1})} style={StyleSheet.absoluteFill}
                onPress={(e: PressAt) => {
                  const {y} = pressPoint(e);
                  const min = Math.floor(((y / hourHeight) * 60) / slotMinutes) * slotMinutes;
                  const start = s + min * 60000;
                  openQuick(start, start + defaultDuration * 60000);
                }} />
            )}
            {/* outside business hours: shaded; one line per hour */}
            {!bh(k) ? <View pointerEvents="none" style={[StyleSheet.absoluteFill, {backgroundColor: colors.surfaceContainerLow}]} /> : (
              <>
                <View pointerEvents="none" style={{position: 'absolute', left: 0, right: 0, top: 0, height: businessHours.start * hourHeight, backgroundColor: colors.surfaceContainerLow}} />
                <View pointerEvents="none" style={{position: 'absolute', left: 0, right: 0, top: businessHours.end * hourHeight, bottom: 0, backgroundColor: colors.surfaceContainerLow}} />
              </>
            )}
            {hours.map((h) => <View key={h} pointerEvents="none" style={{position: 'absolute', left: 0, right: 0, top: h * hourHeight, height: StyleSheet.hairlineWidth, backgroundColor: colors.outlineVariant}} />)}
            {shown.map((b) => {
              const inner = colW - 4;
              const h = Math.max(b.minPx, (b.height / 60) * hourHeight - 2);
              const span = b.cols > maxCols ? Math.min(b.span, maxCols - 1 - b.col) || 1 : b.span;
              const per = b.cols > maxCols ? maxCols : b.cols;
              const id = b.occ.key + '@' + k;
              return (
                <EventBlock key={id} o={b.occ} sh={sh} past={b.occ.endMs < nowMs} short={h < shortBelow} twoLines={h >= twoLinesFrom}
                  box={{top: (b.top / 60) * hourHeight + 1, height: h, cut: SZ.gapCut((b.height / 60) * hourHeight, h), left: 2 + (b.col * inner) / per, width: (span * inner) / per - 2}}
                  tab={id === tabId} onKey={keyFor(b.occ, k)} register={(n) => { refs.current[id] = n; }} />
              );
            })}
            {[...folded].map(([group, f]) => {
              const id = `${k}/${group}`;
              const press = () => openDay(k, true);
              return (
                <Pressable key={'f' + group} ref={(n: unknown) => { moreRefs.current[id] = n as Focusable; }} onPress={press} accessibilityRole="button" accessibilityLabel={`${S.more(f.occs.length)}, ${dayName(k, true)}`}
                  /* where the press opens a view, the folded events and their actions are reached there */
                  {...(opensView(k) ? null : sh.foldProps(k, f.occs, press, () => moreRefs.current[id]))}
                  style={[styles.more, {top: (f.top / 60) * hourHeight + 1, left: 2 + ((maxCols - 1) * (colW - 4)) / maxCols, width: moreW,
                    backgroundColor: colors.surfaceContainerHighest, borderRadius: shape.small}]}>
                  {({pressed, hovered, focused}: PressState) => (<>
                  <StateLayer color={colors.onSurface} radius={shape.small} pressed={pressed} hovered={hovered} focused={focused} />
                  {/* one line in a 20dp chip: a narrow chip shows the bare count, as the month cell does ("+1156", not "+1156 more" on two lines) */}
                  <Text numberOfLines={1} style={[typescale.labelSmall, {color: colors.onSurface}]}>{moreLabel(moreW, f.occs.length, S.more, fontScale)}</Text>
                  </>)}
                </Pressable>
              );
            })}
            {k === today ? (
              <View pointerEvents="none" accessibilityRole="img" accessibilityLabel={`${str(S, 'now')} ${fmt.time(nowMs)}`} style={[styles.now, {top: nowTop - 1, backgroundColor: colors.error}]}>
                <View style={[styles.nowDot, {backgroundColor: colors.error}]} />
              </View>
            ) : null}
          </View>
        ))}
      </ScrollView>
    </View>
  );
}

/* ── month ───────────────────────────────────────────────────────────────────────────────────── */
function MonthView(props: Shared & {keys: string[]; date: string; ws: number; showWeekNumbers: boolean; setDate: (k: string) => void;
  selectedDate?: string | undefined; onDaySelect?: CalendarProps['onDaySelect'] | undefined; justSwiped: {readonly current: boolean}; isDayDisabled?: CalendarProps['isDayDisabled'] | undefined; dayDescription?: CalendarProps['dayDescription'] | undefined}) {
  const {S, fmt, today, idx, visible, keys, date, ws, showWeekNumbers, setDate, holidayMap, width, openDay, openEvent, colorsFor, density, nowMs,
    selectedDate, onDaySelect, justSwiped, isDayDisabled, dayDescription} = props;
  /* a picker draws the picked day filled, so today gives up the fill and takes an outline, as on `DatePicker` */
  const selecting = onDaySelect != null || selectedDate !== undefined;
  const {colors, typescale, shape} = useTheme();
  const {fontScale} = useWindowDimensions();
  const [cellH, setCellH] = React.useState(96);
  const wn = showWeekNumbers ? 32 : 0;
  const cellW = (width - wn) / 7;
  const month = date.slice(0, 7);
  const rows = Array.from({length: 6}, (_, r) => keys.slice(r * 7, r * 7 + 7));
  const chipH = density === 'compact' ? 18 : 20;
  /* the description has its own line under the day number; event chips start below it */
  const noteH = dayDescription ? Math.ceil(Number(typescale.labelSmall.lineHeight ?? 16) * Math.max(1, fontScale)) : 0;
  const headH = 28 + noteH;
  const maxLanes = Math.max(0, Math.floor((cellH - headH - chipH) / (chipH + 2)));
  /* one roving stop across the 42 days: arrows day/week, Home/End week edges, PageUp/PageDown month */
  const [focusKey, setFocusKey] = React.useState(selectedDate || date);
  // eslint-disable-next-line react-hooks/set-state-in-effect -- the roving stop follows a newly picked day and otherwise keeps where the arrows left it, so it is not derived
  React.useEffect(() => { if (selectedDate) setFocusKey(selectedDate); }, [selectedDate]);
  const tabKey = keys.includes(focusKey) ? focusKey : date;
  const refs = React.useRef<Record<string, Focusable>>({});
  const pending = React.useRef<string | null>(null);
  React.useEffect(() => { if (pending.current) { refs.current[pending.current]?.focus?.(); pending.current = null; } });
  const moveTo = (k: string) => {
    setFocusKey(k); pending.current = k;
    if (!keys.includes(k) || k.slice(0, 7) !== month) setDate(k);
  };
  /* every way of pressing a day ends here: pointer, Enter or Space, and a screen reader's `activate` */
  const pressDay = (k: string) => {
    if (onDaySelect && justSwiped.current) return;
    setFocusKey(k);
    if (isDayDisabled?.(k)) return;
    if (!onDaySelect) { openDay(k); return; }
    /* a pick in the grey days of another month shows that month; a pick in this one leaves the grid still */
    if (k.slice(0, 7) !== month) moveTo(k);
    onDaySelect(k);
  };
  /* A day that cannot be picked stays focusable, so the arrows reach it and its reason is heard. react-native-web
     turns every disabled prop into `<button disabled>`, which takes no focus, so the state is set on the node. */
  const markDisabled = (node: unknown, off: boolean) => {
    const el = node as {setAttribute?: (n: string, v: string) => void; removeAttribute?: (n: string) => void} | null;
    if (Platform.OS !== 'web' || !el?.setAttribute) return;
    if (off) el.setAttribute('aria-disabled', 'true'); else el.removeAttribute?.('aria-disabled');
  };
  const onKey = (k: string) => (e: KeyEvent) => {
    const rtl = props.rtl;
    const step = ({ArrowLeft: arrowStep('ArrowLeft', rtl), ArrowRight: arrowStep('ArrowRight', rtl), ArrowUp: -7, ArrowDown: 7} as Record<string, number>)[e.key];
    if (step) { e.preventDefault(); e.stopPropagation?.(); moveTo(CC.addDays(k, step)); return; }
    if (e.key === 'Home' || e.key === 'End') { e.preventDefault(); const wd = (CC.weekday(k) - ws + 7) % 7; moveTo(CC.addDays(k, e.key === 'Home' ? -wd : 6 - wd)); return; }
    if (e.key === 'PageUp' || e.key === 'PageDown') { e.preventDefault(); e.stopPropagation?.(); moveTo(CC.shiftDate('month', k, e.key === 'PageUp' ? -1 : 1)); return; }
    if (e.key === 'Enter' || e.key === ' ') {
      /* a pick is left to the button's own click: picking here too would pick twice where `preventDefault` on
         keydown does not stop the click a Space sends on keyup. A held key picks once. */
      if (onDaySelect) { if (e.repeat) e.preventDefault(); return; }
      e.preventDefault(); pressDay(k);
    }
  };
  return (
    <View style={{flex: 1}}>
      <View style={styles.row}>
        {showWeekNumbers ? <View style={{width: wn}} /> : null}
        {fmt.wdNames(ws).map((n, i) => (
          <View key={i} style={{width: cellW, alignItems: 'center', paddingVertical: 6}}>
            <Text style={[typescale.labelMedium, {color: colors.onSurfaceVariant}]}>{n}</Text>
          </View>
        ))}
      </View>
      <View style={{flex: 1, marginBottom: props.inset}} onLayout={(e: {nativeEvent: {layout: {height: number}}}) => { const h = Math.floor(e.nativeEvent.layout.height / 6); if (h > 0 && h !== cellH) setCellH(Math.max(TARGET, h)); }}>
        {rows.map((row) => {
          const occs = CC.queryKeys(idx, row).filter(visible);
          const bars = CC.layoutBars(occs, row);
          const foldedPer = row.map((_, c) => bars.filter((b) => b.lane >= maxLanes && b.start <= c && c < b.start + b.span).map((b) => b.occ));
          return (
            <View key={row[0]} style={[styles.row, {height: cellH, borderTopColor: colors.outlineVariant, borderTopWidth: StyleSheet.hairlineWidth}]}>
              {showWeekNumbers ? (
                <View style={{width: wn, alignItems: 'center', paddingTop: 6}}>
                  <Text accessibilityLabel={S.weekNumber(CC.isoWeek(row[0] ?? date))} style={[typescale.labelSmall, {color: colors.onSurfaceVariant}]}>{CC.isoWeek(row[0] ?? date)}</Text>
                </View>
              ) : null}
              <View style={{width: cellW * 7, height: cellH}}>
                <View style={[styles.row, StyleSheet.absoluteFill]}>
                  {row.map((k, c) => {
                    const out = k.slice(0, 7) !== month;
                    const isToday = k === today;
                    const n = (idx.byDay.get(k) || []).filter(visible).length;
                    const hol = holidayMap?.get(k);
                    const holidayShown = Boolean(hol) && width >= 600;
                    const folded = foldedPer[c] ?? [];
                    const hidden = folded.length;
                    const press = () => pressDay(k);
                    const reason = isDayDisabled?.(k);
                    const off = Boolean(reason);
                    const on = k === selectedDate;
                    const note = dayDescription?.(k) || undefined;
                    /* a cell too short for both lines keeps the description; the name still counts the folded events */
                    const shownMore = hidden && (!note || SZ.moreFitsUnder(headH, noteH, cellH)) ? moreLabel(cellW, hidden, S.more, fontScale) : '';
                    /* an unavailable today is outlined: its faded number would be lost on the fill */
                    const filledNum = on || (isToday && !selecting && !off);
                    return (
                      <Pressable key={k} ref={(nd: unknown) => { refs.current[k] = nd as Focusable; markDisabled(nd, off); }} onPress={press} {...props.foldProps(k, folded, press, () => refs.current[k])}
                        accessibilityRole="button" accessibilityLabel={monthDayName({num: fmt.dnum(k), full: fmt.full(k), events: S.events(n), count: n, picking: onDaySelect != null, selected: on && onDaySelect == null ? str(S, 'selected') : undefined, note,
                          reason: typeof reason === 'string' ? reason : undefined, holiday: hol?.name, holidayShown, hidden, shownMore, more: S.more})}
                        {...(onDaySelect || off ? {accessibilityState: {...(onDaySelect ? {selected: on} : null), ...(off ? {disabled: true} : null)}} : null)}
                        /* on the web the state is `markDisabled`'s */
                        {...(off && Platform.OS !== 'web' ? {disabled: true} : null)}
                        {...web({tabIndex: k === tabKey ? 0 : -1, onKeyDown: onKey(k), 'aria-current': isToday ? 'date' : undefined, ...(onDaySelect ? {'aria-pressed': on} : null)})}
                        style={[styles.cell, {width: cellW, height: cellH, borderStartColor: colors.outlineVariant, borderStartWidth: c ? StyleSheet.hairlineWidth : 0,
                          backgroundColor: out ? colors.surfaceContainerLowest : 'transparent'}, off && Platform.OS === 'web' ? ({cursor: 'auto'} as object) : null]}>
                        {({pressed, hovered, focused}: PressState) => (<>
                        <StateLayer color={colors.onSurface} radius={0} pressed={!off && pressed} hovered={!off && hovered} focused={focused} />
                        <View style={styles.cellHead}>
                          <View style={[styles.cellNum, {backgroundColor: filledNum ? colors.primary : 'transparent'}, isToday && !filledNum ? {borderWidth: 1, borderColor: colors.primary} : null]}>
                            <Text style={[typescale.labelMedium, {color: filledNum ? colors.onPrimary : isToday ? colors.primary : out ? colors.onSurfaceVariant : colors.onSurface}, off && !on ? {opacity: 0.38} : null]}>{fmt.dnum(k)}</Text>
                          </View>
                          {hol && holidayShown ? <><WordGap /><Text numberOfLines={1} style={[typescale.labelSmall, {flex: 1, color: colors.tertiary}]}>{hol.name}</Text></> : null}
                        </View>
                        {note ? (<>
                          <WordGap />
                          <Text numberOfLines={1} style={[typescale.labelSmall, styles.cellNote, {color: colors.onSurfaceVariant}]}>{note}</Text>
                        </>) : null}
                        {shownMore ? (<>
                          <WordGap />
                          <Text numberOfLines={1} style={[typescale.labelSmall, styles.cellMore, {color: colors.onSurfaceVariant}]}>{shownMore}</Text>
                        </>) : null}
                        </>)}
                      </Pressable>
                    );
                  })}
                </View>
                {bars.filter((b) => b.lane < maxLanes).map((b) => {
                  const o = b.occ;
                  const c = colorsFor(o);
                  const filled = o.allDay || b.span > 1;
                  return (
                    <Pressable key={o.key + row[0]} onPress={() => openEvent(o)} accessibilityRole="button" {...props.actionProps(o)} {...web({tabIndex: props.hasActions(o) ? 0 : -1})}
                      accessibilityLabel={spokenFor(o, fmt, S, o.calendarId != null ? props.calMap[String(o.calendarId)]?.name : undefined,
                        filled || width >= 600 ? [...(!filled ? [fmt.time(o.startMs)] : []), titleOf(o, S)] : [])}
                      style={[styles.chipBar, !filled && width < 600 ? {justifyContent: 'center'} : null, {top: headH + b.lane * (chipH + 2), height: chipH, ...(props.rtl ? {right: b.start * cellW + 2} : {left: b.start * cellW + 2}), width: b.span * cellW - 4, borderRadius: shape.extraSmall,
                        backgroundColor: filled ? (o.endMs < nowMs ? c.past : c.bg) : 'transparent'}]}>
                      {({pressed, hovered, focused}: PressState) => (<>
                      <StateLayer color={filled ? c.fg : colors.onSurface} radius={shape.extraSmall} pressed={pressed} hovered={hovered} focused={focused} />
                      {!filled ? <View style={[styles.dot, {backgroundColor: c.accent}]} /> : null}
                      {!filled && width < 600 ? null : <Text numberOfLines={1} style={[typescale.labelSmall, {flexShrink: 1, color: filled ? c.fg : colors.onSurface, textDecorationLine: o.status === 'cancelled' ? 'line-through' : 'none'}]}>
                        {!filled && width >= 600 ? fmt.time(o.startMs) + ' ' : ''}{o.busyOnly ? str(S, 'busy') : (o.title || str(S, 'untitled'))}
                      </Text>}
                      </>)}
                    </Pressable>
                  );
                })}
              </View>
            </View>
          );
        })}
      </View>
    </View>
  );
}

/* ── year heat map ───────────────────────────────────────────────────────────────────────────── */
function YearView(props: Shared & {date: string; ws: number; openMonth: (k: string) => void}) {
  const {S, fmt, today, idx, visible, date, ws, openMonth, width, openDay} = props;
  const {colors, typescale, shape} = useTheme();
  const y = date.slice(0, 4);
  const counts = React.useMemo(() => {
    const m = new Map<string, number>();
    for (const [k, list] of idx.byDay) m.set(k, list.filter(visible).length);
    return m;
  }, [idx, visible]);
  const max = Math.max(1, ...counts.values());
  const level = (n: number) => (!n ? 0 : Math.min(4, 1 + Math.floor(((n - 1) / max) * 4)));
  const none = {bg: 'transparent', fg: colors.onSurface};
  const heat = [
    none, {bg: colors.surfaceContainerHighest, fg: colors.onSurface}, {bg: colors.secondaryContainer, fg: colors.onSecondaryContainer},
    {bg: colors.primaryContainer, fg: colors.onPrimaryContainer}, {bg: colors.primary, fg: colors.onPrimary},
  ];
  /* Compact widths show one month per row: two months side by side left each day about 23dp wide on a 360dp phone,
     under even the 24dp minimum target. One per row gives 48dp days at 360dp. */
  const perRow = width < 600 ? 1 : width < 1040 ? 3 : 4;
  const monthW = (width - 16) / perRow - 8;
  const cell = Math.floor(monthW / 7);
  /* one stop for the whole year; the arrows stop at its first and last day */
  const yearDays = React.useMemo(() => Array.from({length: 12}, (_, m) => {
    const first = `${y}-${String(m + 1).padStart(2, '0')}-01`;
    return CC.viewDays('month', first, {weekStart: ws}).filter((k) => k.slice(0, 7) === first.slice(0, 7));
  }), [y, ws]);
  const allDays = yearDays.flat();
  const dayStop = useDayStops(allDays, date, (from, key) => {
    const to = gridDay(from, key, props.rtl, ws);
    if (to === undefined || allDays.includes(to)) return to;
    /* a week that crosses the year: Home and End stop at its first and last day */
    return key === 'Home' ? allDays[0] : key === 'End' ? allDays[allDays.length - 1] : from;
  }, (from) => y + from.slice(4));
  return (
    <ScrollView style={{flex: 1}} contentContainerStyle={[styles.yearGrid, {padding: 8, paddingBottom: 8 + props.inset}]} accessibilityLabel={str(S, 'heat')}>
      {Array.from({length: 12}, (_, m) => {
        const first = `${y}-${String(m + 1).padStart(2, '0')}-01`;
        const lead = (CC.weekday(first) - ws + 7) % 7;
        const days = yearDays[m] ?? [];
        return (
          <View key={m} style={{width: monthW, margin: 4}}>
            <Pressable onPress={() => openMonth(first)} accessibilityRole="button" accessibilityLabel={fmt.monthYear(first)}
              style={{minHeight: TARGET, justifyContent: 'center', paddingHorizontal: 4}}>
              {({pressed, hovered, focused}: PressState) => (
                <>
                  <StateLayer color={colors.onSurface} radius={0} pressed={pressed} hovered={hovered} focused={focused} />
                  <Text style={[typescale.titleSmall, {color: colors.onSurface}]}>{fmt.month(first)}</Text>
                </>
              )}
            </Pressable>
            <View style={styles.wrap}>
              {fmt.wdNames(ws).map((n, i) => <Text key={'h' + i} style={[typescale.labelSmall, {width: cell, textAlign: 'center', color: colors.onSurfaceVariant}]}>{n.slice(0, 1)}</Text>)}
              {Array.from({length: lead}, (_, i) => <View key={'b' + i} style={{width: cell, height: cell}} />)}
              {days.map((k) => {
                const n = counts.get(k) || 0;
                const h = heat[level(n)] ?? none;
                return (
                  <Pressable key={k} onPress={() => openDay(k)} accessibilityRole="button" accessibilityLabel={`${fmt.full(k)}, ${S.events(n)}`} {...dayStop(k)} {...(k === today ? web({'aria-current': 'date'}) : null)}
                    style={{width: cell, height: cell, alignItems: 'center', justifyContent: 'center'}}>
                    {({pressed, hovered, focused}: PressState) => (
                      <View style={{width: cell - 4, height: cell - 4, borderRadius: shape.full, alignItems: 'center', justifyContent: 'center', backgroundColor: h.bg,
                        borderWidth: k === today ? 2 : 0, borderColor: colors.primary}}>
                        <StateLayer color={h.fg} radius={shape.full} pressed={pressed} hovered={hovered} focused={focused} />
                        <Text style={[typescale.labelSmall, {color: h.fg}]}>{fmt.dnum(k)}</Text>
                      </View>
                    )}
                  </Pressable>
                );
              })}
            </View>
          </View>
        );
      })}
    </ScrollView>
  );
}

/* ── agenda list, virtualised with the core's row math ───────────────────────────────────────── */
function ListView(props: Shared & {date: string; query: string; focusDay: {readonly current: string | null}; restoreFocus: (node: Focusable) => void}) {
  const {S, fmt, today, idx, visible, date, colorsFor, openEvent, density, calMap, nowMs, renderEvent} = props;
  const {colors, typescale} = useTheme();
  const groups = React.useMemo(() => {
    const g: Array<{key: string; items: Occ[]}> = [];
    const keysWith = [...idx.byDay.keys()].sort();
    for (const k of keysWith) { const items = (idx.byDay.get(k) || []).filter(visible); if (items.length) g.push({key: k, items}); }
    return g;
  }, [idx, visible]);
  const rows = React.useMemo(() => CC.listRows(groups, {header: 40, row: density === 'compact' ? TARGET : 56}), [groups, density]);
  const [scrollY, setScrollY] = React.useState(0);
  const [vh, setVh] = React.useState(600);
  const [a, b] = CC.visibleRange(rows, scrollY, vh);
  const scroller = React.useRef<{scrollTo?: (o: {y: number; animated?: boolean}) => void} | null>(null);
  const startRow = rows.find((r) => r.type === 'header' && r.dayKey >= date);
  // eslint-disable-next-line react-hooks/set-state-in-effect -- records the position given to `scrollTo` on the line itself, which needs the committed scroll view
  React.useEffect(() => { const y = startRow ? startRow.top : 0; setScrollY(y); scroller.current?.scrollTo?.({y, animated: false}); }, [date, rows.length]); // eslint-disable-line react-hooks/exhaustive-deps
  /* Opened by a day or a "+N": the day's first row takes the focus, once the list has scrolled far enough to draw it. */
  const wanted = props.focusDay.current;
  const target = wanted === date ? rows.find((r) => r.type !== 'header' && r.dayKey === wanted) : undefined;
  const targetNode = React.useRef<Focusable>(null);
  React.useEffect(() => {
    if (!props.focusDay.current || (target && !targetNode.current)) return;
    props.restoreFocus(targetNode.current);
  });
  if (!rows.length) {
    return (
      <View style={styles.empty}>
        <Text style={[typescale.titleMedium, {color: colors.onSurface, textAlign: 'center'}]}>{str(S, 'noEvents')}</Text>
        {showEmptyHint({fab: props.fabShown, readOnly: props.readOnly}) ? <Text style={[typescale.bodyMedium, {color: colors.onSurfaceVariant, textAlign: 'center', marginTop: 4}]}>{str(S, 'noEventsHint')}</Text> : null}
      </View>
    );
  }
  return (
    <ScrollView ref={scroller as never} style={{flex: 1}} scrollEventThrottle={16}
      onLayout={(e: {nativeEvent: {layout: {height: number}}}) => setVh(e.nativeEvent.layout.height || 600)}
      onScroll={(e: {nativeEvent: {contentOffset: {y: number}}}) => setScrollY(e.nativeEvent.contentOffset.y)}
      contentContainerStyle={{height: rows.total + props.inset}}>
      {rows.slice(a, b).map((r) => (r.type === 'header' ? (
        <View key={'h' + r.dayKey} accessibilityRole="header" style={[styles.listHead, {top: r.top, height: r.height, backgroundColor: colors.surface}]}>
          <Text style={[typescale.titleSmall, {color: r.dayKey === today ? colors.primary : colors.onSurface}]}>
            {(r.dayKey === today ? str(S, 'today') + ' · ' : '') + fmt.full(r.dayKey)}
          </Text>
        </View>
      ) : (() => {
        const o = r.item!; const c = colorsFor(o);
        return (
          <Pressable key={o.key + r.dayKey} onPress={() => openEvent(o)} accessibilityRole="button" {...props.actionProps(o)}
            ref={target && o.key === target.item?.key && r.dayKey === target.dayKey ? (n: unknown) => { targetNode.current = n as Focusable; } : undefined}
            accessibilityLabel={spokenFor(o, fmt, S, o.calendarId != null ? calMap[String(o.calendarId)]?.name : undefined,
              [o.allDay ? str(S, 'allDay') : `${fmt.time(o.startMs)} – ${fmt.time(o.endMs)}`, ...(renderEvent ? [] : [titleOf(o, S), o.location && !o.busyOnly && density !== 'compact' ? o.location : ''])])}
            style={[styles.listRow, {top: r.top, height: r.height}]}>
            {({pressed, hovered, focused}: PressState) => (<>
            {/* after a consumer's content, which may be opaque, so the layer and its focus ring stay visible */}
            {renderEvent ? null : <StateLayer color={colors.onSurface} pressed={pressed} hovered={hovered} focused={focused} />}
            <Text style={[typescale.labelMedium, {width: 104, color: colors.onSurfaceVariant}]}>{o.allDay ? str(S, 'allDay') : `${fmt.time(o.startMs)} – ${fmt.time(o.endMs)}`}</Text>
            <WordGap />
            <View style={[styles.dot, {width: 10, height: 10, backgroundColor: c.accent, borderStyle: o.status === 'tentative' ? 'dashed' : 'solid'}]} />
            <View style={{flex: 1, minWidth: 0, overflow: 'hidden'}}>
              {renderEvent ? renderEvent(o, {short: false}) : <>
              <Text numberOfLines={1} style={[typescale.bodyLarge, {color: o.endMs < nowMs ? colors.onSurfaceVariant : colors.onSurface, textDecorationLine: o.status === 'cancelled' ? 'line-through' : 'none'}]}>
                {o.busyOnly ? str(S, 'busy') : (o.title || str(S, 'untitled'))}
              </Text>
              {o.location && !o.busyOnly && density !== 'compact' ? <WordGap /> : null}
              {o.location && !o.busyOnly && density !== 'compact' ? <Text numberOfLines={1} style={[typescale.bodySmall, {color: colors.onSurfaceVariant}]}>{o.location}</Text> : null}
              </>}
            </View>
            {o.editable === false ? <Icon name="lock" size={16} color={colors.onSurfaceVariant} accessibilityLabel={str(S, 'readOnly')} /> : null}
            {renderEvent ? <StateLayer color={colors.onSurface} pressed={pressed} hovered={hovered} focused={focused} /> : null}
            </>)}
          </Pressable>
        );
      })()))}
    </ScrollView>
  );
}

/* ── resource timeline ───────────────────────────────────────────────────────────────────────── */
function TimelineView(props: Shared & {date: string; resources: NonNullable<CalendarProps['resources']>; hourHeight: number; scrollToHour: number}) {
  const {S, fmt, tz, today, nowMs, idx, visible, date, resources, hourHeight, scrollToHour, openQuick, openEvent, colorsFor, calMap, readOnly, slotMinutes, defaultDuration, size, renderEvent} = props;
  const {colors, typescale, shape} = useTheme();
  const hourW = Math.round(hourHeight * 1.5);
  const nameW = size === 'compact' ? 96 : 160;
  const rowH = 56;
  const s0 = CC.dayStart(date, tz); const s1 = CC.dayStart(CC.addDays(date, 1), tz);
  /* opens where the grid does: the hour before now today, `scrollToHour` otherwise */
  const hscroll = React.useRef<{scrollTo?: (o: {x: number; animated?: boolean}) => void} | null>(null);
  const startHour = date === today ? Math.max(0, CC.zoned(nowMs, tz).h - 1) : scrollToHour;
  React.useEffect(() => { hscroll.current?.scrollTo?.({x: startHour * hourW, animated: false}); }, [date, hourW]); // eslint-disable-line react-hooks/exhaustive-deps
  const occs = (idx.byDay.get(date) || []).filter((o) => visible(o) && o.resourceId != null);
  if (!resources.length) return <View style={styles.empty}><Text style={[typescale.bodyLarge, {color: colors.onSurfaceVariant}]}>{str(S, 'noResources')}</Text></View>;
  const items: Array<{type: 'group'; name: string} | {type: 'res'; r: (typeof resources)[number]}> = [];
  resources.forEach((r, i) => { if (r.group && r.group !== resources[i - 1]?.group) items.push({type: 'group', name: r.group}); items.push({type: 'res', r}); });
  const hours = Array.from({length: 24}, (_, h) => h);
  /* The hour header is a row, so it mirrors under RTL; everything placed by time mirrors with it. */
  const rtl = props.rtl;
  const atX = (x: number) => (rtl ? {right: x} : {left: x});
  /* Overlapping bookings stack in the row. The row grows so each bar keeps room for its line of text. */
  const lineH = Number(typescale.labelMedium.lineHeight ?? 16);
  const laid = new Map<string, {boxes: DayBox[]; h: number}>();
  for (const r of resources) {
    const boxes = CC.layoutDay(occs.filter((o) => String(o.resourceId) === String(r.id)), s0, s1);
    const cols = boxes.reduce((m, b) => Math.max(m, b.cols), 1);
    laid.set(String(r.id), {boxes, h: Math.max(rowH, 4 + cols * (lineH + 2))});
  }
  const rowOf = (id: string | number) => laid.get(String(id)) ?? {boxes: [], h: rowH};
  return (
    <ScrollView style={{flex: 1}}>
      <View style={styles.row}>
        <View style={{width: nameW}}>
          <View style={{height: 32}} />
          {items.map((it, i) => (it.type === 'group' ? (
            <View key={'g' + i} style={{height: 28, justifyContent: 'center', paddingHorizontal: 8}}><Text style={[typescale.labelMedium, {color: colors.primary}]}>{it.name}</Text></View>
          ) : (
            <View key={String(it.r.id)} accessibilityRole="header" style={{height: rowOf(it.r.id).h, justifyContent: 'center', paddingHorizontal: 8, borderTopColor: colors.outlineVariant, borderTopWidth: StyleSheet.hairlineWidth}}>
              <Text numberOfLines={1} style={[typescale.labelLarge, {color: colors.onSurface}]}>{it.r.name}</Text>
              {it.r.capacity ? <Text numberOfLines={1} style={[typescale.labelSmall, {color: colors.onSurfaceVariant}]}>{it.r.capacity}</Text> : null}
            </View>
          )))}
        </View>
        <ScrollView ref={hscroll as never} horizontal style={{flex: 1}} contentContainerStyle={{width: 24 * hourW}}>
          <View>
            <View style={[styles.row, {height: 32}]}>
              {hours.map((h) => <Text key={h} style={[typescale.labelSmall, {width: hourW, paddingStart: 4, color: colors.onSurfaceVariant}]}>{fmt.hour(h)}</Text>)}
            </View>
            {items.map((it, i) => {
              if (it.type === 'group') return <View key={'g' + i} style={{height: 28, backgroundColor: colors.surfaceContainerLow}} />;
              const {boxes, h: rowHeight} = rowOf(it.r.id);
              return (
                <View key={String(it.r.id)} style={{height: rowHeight, width: 24 * hourW, borderTopColor: colors.outlineVariant, borderTopWidth: StyleSheet.hairlineWidth}}>
                  {readOnly ? null : (
                    <Pressable accessible={false} {...web({tabIndex: -1})} style={StyleSheet.absoluteFill}
                      onPress={(e: PressAt) => {
                        const {x} = pressPoint(e);
                        const min = Math.floor((((rtl ? 24 * hourW - x : x) / hourW) * 60) / slotMinutes) * slotMinutes;
                        openQuick(s0 + min * 60000, s0 + (min + defaultDuration) * 60000, false, it.r.id);
                      }} />
                  )}
                  {hours.map((h) => <View key={h} pointerEvents="none" style={{position: 'absolute', top: 0, bottom: 0, ...atX(h * hourW), width: StyleSheet.hairlineWidth, backgroundColor: colors.outlineVariant}} />)}
                  {boxes.map((b) => {
                    const c = colorsFor(b.occ);
                    const hgt = (rowHeight - 4) / b.cols;
                    return (
                      <Pressable key={b.occ.key} onPress={() => openEvent(b.occ)} accessibilityRole="button" {...props.actionProps(b.occ)}
                        accessibilityLabel={`${spokenFor(b.occ, fmt, S, b.occ.calendarId != null ? calMap[String(b.occ.calendarId)]?.name : undefined, renderEvent ? [] : [titleOf(b.occ, S)])}, ${str(S, 'resource')} ${it.r.name}`}
                        style={[styles.bar, {top: 2 + b.col * hgt, height: hgt - 2, ...atX((b.top / 60) * hourW + 1), width: Math.max(8, (b.height / 60) * hourW - 2),
                          backgroundColor: b.occ.endMs < nowMs ? c.past : c.bg, borderRadius: shape.small, borderStartColor: c.accent, borderStartWidth: 4}]}>
                        {({pressed, hovered, focused}: PressState) => (<>
                        {renderEvent ? renderEvent(b.occ, {short: true}) : null}
                        <StateLayer color={c.fg} radius={shape.small} pressed={pressed} hovered={hovered} focused={focused} />
                        {renderEvent ? null : <Text numberOfLines={1} style={[typescale.labelMedium, {color: c.fg}]}>{b.occ.busyOnly ? str(S, 'busy') : (b.occ.title || str(S, 'untitled'))}</Text>}
                        </>)}
                      </Pressable>
                    );
                  })}
                  {date === today ? <View pointerEvents="none" style={{position: 'absolute', top: 0, bottom: 0, width: 2, ...atX((CC.minutesIntoDay(nowMs, tz) / 60) * hourW), backgroundColor: colors.error}} /> : null}
                </View>
              );
            })}
          </View>
        </ScrollView>
      </View>
    </ScrollView>
  );
}

/* ── sidebar (expanded widths): mini month and calendars ─────────────────────────────────────── */
function Sidebar(props: Shared & {date: string; setDate: (k: string) => void; ws: number; calendars: Array<{id: string | number; name: string; color: string}>;
  hidden: Set<string>; setHidden: (s: Set<string>) => void; viewKeys: string[]; P: unknown}) {
  const {S, fmt, today, date, setDate, ws, calendars, hidden, setHidden, viewKeys, colorsFor} = props;
  const {colors, typescale, shape} = useTheme();
  const [mini, setMini] = React.useState(date.slice(0, 7) + '-01');
  // eslint-disable-next-line react-hooks/set-state-in-effect -- the mini month is also paged on its own; moving this into render would change the commit in which the day focus restore sees new days
  React.useEffect(() => { setMini(date.slice(0, 7) + '-01'); }, [date.slice(0, 7)]); // eslint-disable-line react-hooks/exhaustive-deps
  const days = CC.viewDays('month', mini, {weekStart: ws});
  const cell = 32;
  const miniStop = useDayStops(days, days.includes(date) ? date : mini, (from, key) => {
    const to = gridDay(from, key, props.rtl, ws);
    /* a move out of the month shows that month; one into its grey days only moves the focus */
    if (to !== undefined && (!days.includes(to) || key === 'PageUp' || key === 'PageDown')) setMini(to.slice(0, 7) + '-01');
    return to;
  });
  return (
    <View style={[styles.sidebar, {borderEndColor: colors.outlineVariant}]}>
      <View style={styles.row}>
        <Text style={[typescale.titleSmall, {flex: 1, color: colors.onSurface, alignSelf: 'center'}]}>{fmt.monthYear(mini)}</Text>
        <IconButton icon={<Icon name={chevronNames(props.rtl).prev} />} accessibilityLabel={str(S, 'prev')} onPress={() => setMini(CC.shiftDate('month', mini, -1))} />
        <IconButton icon={<Icon name={chevronNames(props.rtl).next} />} accessibilityLabel={str(S, 'next')} onPress={() => setMini(CC.shiftDate('month', mini, 1))} />
      </View>
      <View style={[styles.wrap, {width: cell * 7}]}>
        {fmt.wdNames(ws).map((n, i) => <Text key={'h' + i} style={[typescale.labelSmall, {width: cell, textAlign: 'center', color: colors.onSurfaceVariant}]}>{n.slice(0, 1)}</Text>)}
        {days.map((k) => {
          const inView = viewKeys.includes(k); const isToday = k === today; const out = k.slice(0, 7) !== mini.slice(0, 7);
          return (
            <Pressable key={k} onPress={() => setDate(k)} accessibilityRole="button" accessibilityLabel={fmt.full(k)} {...miniStop(k)}
              hitSlop={8} style={{width: cell, height: cell, alignItems: 'center', justifyContent: 'center'}}>
              {({pressed, hovered, focused}: PressState) => (
                <View style={{width: 28, height: 28, borderRadius: shape.full, alignItems: 'center', justifyContent: 'center',
                  backgroundColor: isToday ? colors.primary : inView ? colors.secondaryContainer : 'transparent'}}>
                  <StateLayer color={isToday ? colors.onPrimary : inView ? colors.onSecondaryContainer : colors.onSurface} radius={shape.full} pressed={pressed} hovered={hovered} focused={focused} />
                  <Text style={[typescale.labelSmall, {color: isToday ? colors.onPrimary : inView ? colors.onSecondaryContainer : out ? colors.onSurfaceVariant : colors.onSurface}]}>{fmt.dnum(k)}</Text>
                </View>
              )}
            </Pressable>
          );
        })}
      </View>
      {calendars.length ? <Text style={[typescale.titleSmall, {color: colors.onSurface, marginTop: 16}]}>{str(S, 'calendars')}</Text> : null}
      {calendars.map((c) => {
        const on = !hidden.has(String(c.id));
        const tone = colorsFor({id: 'x', start: 0, color: c.color});
        return (
          <Pressable key={String(c.id)} onPress={() => { const n = new Set(hidden); if (on) n.add(String(c.id)); else n.delete(String(c.id)); setHidden(n); }}
            accessibilityRole="checkbox" accessibilityState={{checked: on}} {...web({'aria-checked': on})} accessibilityLabel={c.name} style={[styles.line, {minHeight: TARGET}]}>
            {({pressed, hovered, focused}: PressState) => (<>
            <StateLayer color={colors.onSurface} pressed={pressed} hovered={hovered} focused={focused} />
            <View style={{width: 18, height: 18, borderRadius: 2, borderWidth: 2, borderColor: tone.accent, backgroundColor: on ? tone.accent : 'transparent', alignItems: 'center', justifyContent: 'center'}}>
              {on ? <Icon name="check" size={14} color={colors.surface} /> : null}
            </View>
            <Text style={[typescale.bodyMedium, {flex: 1, color: colors.onSurface}]}>{c.name}</Text>
            </>)}
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {overflow: 'hidden', minHeight: 320},
  toolbar: {flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 8, paddingVertical: 4, minHeight: 56, borderBottomWidth: StyleSheet.hairlineWidth},
  todayIcon: {width: 40, height: 40, alignItems: 'center', justifyContent: 'center'},
  todayBtn: {height: 40, paddingHorizontal: 16, borderWidth: 1, alignItems: 'center', justifyContent: 'center', marginEnd: 4},
  searchRow: {flexDirection: 'row', alignItems: 'center', gap: 8, marginHorizontal: 8, marginBottom: 4, paddingStart: 16, minHeight: 48},
  input: {flex: 1, paddingVertical: 8, minHeight: 48},
  /* A horizontal ScrollView is a flex child that grows on the MAIN axis of its parent (a column): without
     `flexGrow: 0` it takes the height the grid needed. */
  viewScroll: {flexGrow: 0, flexShrink: 0},
  viewRow: {flexDirection: 'row', gap: 8, paddingHorizontal: 8},
  chip: {flexDirection: 'row', alignItems: 'center', gap: 4, height: 32, paddingHorizontal: 12, borderWidth: 1},
  body: {flex: 1, flexDirection: 'row'},
  main: {flex: 1},
  row: {flexDirection: 'row'},
  wrap: {flexDirection: 'row', flexWrap: 'wrap'},
  dayHead: {alignItems: 'center', justifyContent: 'center', paddingVertical: 4},
  dayNum: {width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center'},
  hourLabel: {position: 'absolute', end: 6, textAlign: 'right'},
  event: {position: 'absolute', paddingHorizontal: 6, paddingVertical: 2, overflow: 'hidden'},
  eventRow: {flexDirection: 'row', alignItems: 'center'},
  /* As tall as its container: a one-line space at the top scrolled out of view while the lines it separates were still
     partly visible, and their text ran together again. */
  wordGap: {position: 'absolute', top: 0, bottom: 0},
  bar: {position: 'absolute', paddingHorizontal: 6, justifyContent: 'center', overflow: 'hidden'},
  more: {position: 'absolute', height: 20, alignItems: 'center', justifyContent: 'center'},
  now: {position: 'absolute', left: 0, right: 0, height: 2},
  nowDot: {position: 'absolute', start: -5, top: -4, width: 10, height: 10, borderRadius: 5},
  cell: {paddingTop: 2},
  cellHead: {flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 2, height: 26},
  cellNum: {minWidth: 24, height: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4},
  cellNote: {paddingHorizontal: 2},
  cellMore: {position: 'absolute', bottom: SZ.MORE_BOTTOM, start: 6},
  chipBar: {position: 'absolute', flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 4, overflow: 'hidden'},
  dot: {width: 8, height: 8, borderRadius: 4},
  yearGrid: {flexDirection: 'row', flexWrap: 'wrap'},
  listHead: {position: 'absolute', left: 0, right: 0, justifyContent: 'flex-end', paddingHorizontal: 16, paddingBottom: 6},
  listRow: {position: 'absolute', left: 0, right: 0, flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16},
  empty: {flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24},
  sidebar: {width: 256, padding: 12, borderEndWidth: StyleSheet.hairlineWidth},
  fab: {position: 'absolute', end: 16, bottom: 16, width: 56, height: 56, alignItems: 'center', justifyContent: 'center'},
  sheet: {position: 'absolute', left: 0, right: 0, bottom: 0, paddingTop: 8, maxHeight: '85%'},
  sheetBody: {paddingHorizontal: 24, paddingBottom: 24, gap: 12},
  handle: {alignSelf: 'center', width: 32, height: 4, borderRadius: 2, opacity: 0.4, marginBottom: 8},
  detailsHead: {flexDirection: 'row', alignItems: 'flex-start', gap: 12},
  line: {flexDirection: 'row', alignItems: 'center', gap: 12},
  field: {borderWidth: 1, paddingHorizontal: 16},
  actions: {flexDirection: 'row', justifyContent: 'flex-end', flexWrap: 'wrap', gap: 8},
  action: {minHeight: 40, paddingHorizontal: 16, alignItems: 'center', justifyContent: 'center', flexDirection: 'row'},
  /* A real 48 dp hit area around a smaller visual. `hitSlop` would do it on device, but react-native-web
     does not extend the DOM hit area with it, and the app ships web first. */
  target: {minHeight: TARGET, justifyContent: 'center'},
  snack: {position: 'absolute', start: 16, end: 88, bottom: 16, minHeight: 48, flexDirection: 'row', alignItems: 'center', paddingStart: 16, paddingEnd: 8},
  snackAction: {minHeight: TARGET, paddingHorizontal: 12, justifyContent: 'center'},
  menuLayer: {zIndex: 2},
  hint: {position: 'absolute', start: 16, bottom: 16, paddingHorizontal: 12, paddingVertical: 8, maxWidth: '70%'},
  srOnly: {position: 'absolute', width: 1, height: 1, opacity: 0, overflow: 'hidden'},
  labelGap: {position: 'absolute'},
});

