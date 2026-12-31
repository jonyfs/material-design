# Calendar

A complete calendar: day, N days, week, work week, month, year heat map, a virtualised agenda list and a resource timeline, over one event model with drag-and-drop, recurrence, time zones, undo and full keyboard support.

```jsx
const { Calendar, ThemeProvider } = window.MaterialDesign_910b13;

<ThemeProvider theme="iris">
  <Calendar
    events={events}
    onEventsChange={setEvents}
    calendars={[{ id: 'work', name: 'Trabalho', color: '#0b57d0' }, { id: 'me', name: 'Pessoal', color: 'tertiary' }]}
    locale="pt-BR"
    timeZone="America/Sao_Paulo"
    defaultView="week"
    height={780}
  />
</ThemeProvider>
```

## What the consumer provides

- **Events**: `events` + `onEventsChange` (controlled), or `defaultEvents` (the calendar keeps its own copy), or `loadEvents(range)` for lazy loading. Each change arrives as the next full list plus the put/delete ops that produced it, so a server can apply the same ops.
- **Persistence hooks**: `onEventCreate`, `onEventChange`, `onEventDelete`. A rejected promise rolls the change back and tells the user. `onBeforeEventChange` can veto a change before it happens (capacity limits, blocked hours).
- **Calendars**: `{id, name, color}`. A colour is a hex value or a role (`primary`, `secondary`, `tertiary`, `error`). Hex colours become M3 container and on-container tones through the system's HCT engine when `tokens/_hct.js` is loaded. Without it they become tint/shade mixes. Either way the text on them keeps at least 4.5:1 in every theme and mode.
- **Resources** (optional): `{id, name, group, capacity}`. They enable the Resources view (timeline).
- **Container**: give it a height (`height`, 720 by default). It fills the width and adapts by itself: compact (< 600 px) shows 3 days or one day, a view picker and a bottom sheet; medium hides the details panel; expanded (≥ 1040 px) shows the sidebar and a side panel.
- **Fonts**: the Material Symbols Outlined icon font, which `components/bundle.css` already imports.

## When to use

- Use it for schedules people browse and edit: meetings, shifts, rooms, bookings, a team's agenda.
- To pick one date, use `DatePicker`. To book this week or the next, use `WeekStrip` + `TimeSlotPicker`. A month grid costs a whole screen to answer "Thursday?".
- One calendar per screen. Two side by side split the keyboard model and the live region.

## Behaviour

- **Creating**: drag across empty grid to create (snaps to `slotMinutes`), or click once for a `defaultDuration` event. On touch, hold to start. The quick-add field understands natural language in pt-BR and English: "almoço com Ana terça 12h @Centro", "amanhã das 14h às 15h30", "Dentista 15/12 9:30 por 45 min".
- **Editing**: drag to move (hold Alt to duplicate). Drag the bottom edge to resize. Drag across days in month and the all-day strip. In the timeline, drag across rooms. Esc cancels a drag. Every change shows a snackbar with Undo. Ctrl+Z / Ctrl+Shift+Z undo and redo up to 100 steps.
- **Recurring events** ask "this event / this and following / all" before applying a change or a delete. This becomes an override, a split series (UNTIL), or a shifted master.
- **Dense days** never become slivers. A time cluster wider than 3 columns (week), 4 (3 days) or 8 (day) folds its remainder into "+N" chips per hour. A month day with more events than fit becomes "+N mais", and a very dense week row switches to a count per day.
- **Search** (`/`) filters every view. It accepts `com:` `local:` `cal:` `status:` (`with:` `at:` in English), ignores accents, and Enter opens the results as a list with the matched words highlighted.
- **Status**: tentative events are striped with a dashed border, cancelled ones are struck through, past ones fade toward the surface while staying legible, read-only ones show a lock, `busyOnly` ones show only "Ocupado". Status always comes with a word or icon, never colour alone.
- **Time**: the grid is drawn in `timeZone`. A series repeats in its own `timeZone` across DST. `secondaryTimeZone` adds a second hour column. Brazilian holidays (Easter-based ones included) mark their days by default for `pt-BR`.
- **Locale and direction**: `locale` defaults to `'en'` (`DEFAULT_LOCALE`); pass `locale="pt-BR"` for the Portuguese strings and Brazilian holidays (`holidays="BR"` turns them on for any locale, `false` turns them off). The `rtl` prop mirrors the previous/next chevrons, swipe direction and horizontal arrow keys. In the React Native component, on the web, it defaults to the computed `direction` of the root element, so a `dir="rtl"` page needs no prop; on a device it defaults to `I18nManager.isRTL`. The prop does not mirror the layout by itself, so on the web set `dir="rtl"` on a parent too.
- **Empty hint**: when a day or range has no events, the empty state adds the hint "Use New event to add one." only when the New event button exists (`fab` on and `readOnly` off), so it never points at a missing control.
- **Other tools**: "Próximo horário livre" (F) finds the next free 30 minutes inside `businessHours`. The overflow menu exports and imports `.ics` and prints.

## Keyboard

`D W M Y L R` switch to day, week, month, year, list and resources. `T` goes to today. `J`/`K` or PageDown/PageUp move to the next or previous period. `C` creates, `/` searches, `G` goes to a date ("15/03", "próxima sexta", "março 2027"), `F` finds the next free slot, `?` lists every shortcut.

On a focused event: arrows move between events, Enter opens it, Alt+arrows move it (15 min or 1 day), Shift+↑↓ change its duration, Delete removes it. In the month grid, arrows move between days (roving tabindex), Home/End go to the ends of the week, and Enter opens the day. In the React Native component, the week's day headers, the year's days and the sidebar mini month are each one tab stop. In the headers, ←→ and Home/End move. In the year and the mini month, the keys move as in the month grid; the year's days stop at its first and last day. Every move is announced in a polite live region ("Reunião movido para sex., 13 de nov. 19:15"). Closing the details panel returns focus to where it was.

## Design rules

- Event fills are container tones with on-container text. The 4px start stripe is the calendar's accent tone. Today is a `primary` circle. The now line is `error`.
- Event titles are `labelLarge`, times `labelSmall`. The sidebar's day summary uses `headlineSmallEmphasized`, the one emphasized string on the screen.
- A selected event morphs from `small` to `large` corners and gains a `primary` outline. A dragged ghost rises to elevation level 3.
- A change of view fades, and a move to another period slides in the direction of travel, both with a medium spring (300 ms, `cubic-bezier(0.2, 0, 0, 1)`). The panel and sheet enter with the same curve. `prefers-reduced-motion` (or `reducedMotion`) turns all motion off. A date that moves within the week, month or year on screen moves nothing. `prefers-contrast: more` outlines every event.
- The focus ring is 3px `secondary` with a 2px offset, at least 3:1 on every surface.

## Scale

`CalendarCore.prepare` normalises and buckets the dataset once. After that, each navigation reads only the visible days' buckets and expands recurring series inside the window, jumping straight to the window for old daily and weekly series. The list and the timeline are virtualised (the timeline on both axes), and the month view folds dense rows. With 50,000 events (140 a day), switching views or periods measures about 20–100 ms with production React.

## Not built in

The calendar does not include the parts that need a service: syncing with Google, Outlook, CalDAV or Graph, booking pages and payments, AI scheduling, weather and maps, presence. Connect them through `loadEvents`, the persistence hooks, `onBeforeEventChange` and `renderEvent`.

## React Native

The native component is `native/components/expressive/Calendar.tsx`, next to `DatePicker`, because it is the same family (a date surface with shape-as-state selection) and the native tree groups by role, not by web folder. It takes the same props as `Calendar.d.ts` and draws them with the primitives of the seam (`native/rn.jsx`), the theme of `useTheme()` and colour roles only.

```tsx
import {Calendar} from './native/components/expressive/Calendar.tsx';

<Calendar
  events={events}
  onEventsChange={setEvents}
  calendars={[{id: 'cuts', name: 'Cortes', color: 'primary'}, {id: 'team', name: 'Equipe', color: 'tertiary'}]}
  locale="pt-BR"
  timeZone="America/Sao_Paulo"
  defaultView="week"
  height={720}
/>
```

**One engine.** The component imports `components/src/calendar/calendar-core.js` (dates and zones, RRULE, layout, natural language, edits) and does not copy it. The core has no React and no DOM. It is an ES module whose default export is the engine, with every member also exported by name, so it works in `vite dev` as well as in a build. It cannot be loaded as a classic `<script>`; if the default import yields no engine, the component falls back to a global `CalendarCore` and otherwise throws a named error instead of painting a blank calendar. An app that vendors only `native/` must also vendor that one file at the same relative path (`../../../components/src/calendar/calendar-core.js` from the component). The pt-BR and English strings the native component says are a verbatim subset of `CAL_STRINGS` in `calendar-ui.js`, copied because that file is a classic script with no export. Keep the two in step.

**Same contract, two native aliases.** `firstDayOfWeek` is accepted as an alias of `weekStart`, and `labels` as an alias of `strings`, so the props read like `DatePicker`'s. The d.ts name wins when both are given. `accessibilityLabel` and `testID` are accepted next to `aria-label`.

**Trimming it down (React Native only).**

- `views={['week', 'month']}` limits the view picker and the keyboard shortcuts to those views, in that order. A `view` or `defaultView` not listed shows the first one, without calling `onViewChange`. A press on a day, a "+N" or a month title opens a listed view that shows it, and only moves the date when none does. From a time grid that is a grid with wider columns (`day`, then `days`) or `list`, never one as wide as the current one; a "+N" in the day view opens `list`. Where no listed view shows the first day of a month because it is on a weekend, its title opens the first weekday. On the web, when a press on a day or a "+N" changes the view while focus is in the calendar, focus moves to the day's first event in the list, or else to Today. After a key press the page scrolls that place into view if it has to; after a pointer press it does not scroll. The press is named for what it does, on a "+N" and on a day header: `strings.dayView` when it opens a day ("Open <date>"), `strings.dayList` when it opens the list ("Show <date> in the list"), `strings.dayGo` when it only moves the date ("Go to <date>"). Each takes the formatted date and returns the name. If you override `dayView` alone, it names all three. With one view there is no picker. A list naming only `timeline` without `resources` is ignored.
- On a phone (< 600 dp) the week and work week are drawn as three days, so the picker offers one "3 days" option in their place. If `days` is not listed, that option selects the listed week.
- `showEventDetails={false}` never opens the built-in details sheet, in any view. `onEventClick` still fires, so an app can open its own screen. The sheet is also where Duplicate and Delete live.
- `searchable={false}` removes the search button and the `/` shortcut.

**Picking a day (React Native only).** For a booking screen, the month view can select a day instead of opening it. All four props apply to the month view only.

```tsx
<Calendar
  views={['month']}
  selectedDate={day}
  onDaySelect={setDay}
  isDayDisabled={(d) => (full.has(d) ? 'Fully booked' : false)}
  dayDescription={(d) => (full.has(d) ? 'Full' : free[d] ? `${free[d]} free` : undefined)}
  readOnly
/>
```

- `onDaySelect(date)` turns a press on a day, Enter, Space and the screen reader's activation into a pick. Without it a press opens the day as before. It is not called by the previous and next buttons, the keyboard moving between months, or the sidebar's mini month; those call `onDateChange` only. A pick in the grey days of another month also shows that month, so it calls both.
- `selectedDate` is controlled: keep it in your state. The day is drawn filled, today is outlined, and on the web the day buttons carry `aria-pressed`. Without `onDaySelect` a press still opens the day, so the buttons are not toggles and the picked day's name says `selected` (the `selected` string) instead. It does not move the view, so pass `date` or `defaultDate` when the picked day is in another month.
- `isDayDisabled(date)` returns `true` or a reason, as on `DatePicker`. The day cannot be pressed or picked. It stays reachable with the arrows and the screen reader, which hears the reason. It works with or without `onDaySelect`. An unavailable today is outlined instead of filled. The reason is not drawn; use `dayDescription` for what everyone should see.
- `dayDescription(date)` is one line under the day number, also said in the day's name. A cell on a 320 dp phone fits about five or six characters, and longer text is cut on screen but not in the name. In a short cell it takes the place of the "+N" text, which the name still says.
- Events in a selecting month still open their own details, and a day's "+N" is picked like the rest of the cell, so list the picked day's times or events below the calendar.

**Actions on an event (React Native only).** `eventActions` gives each event its own actions and `onEventAction` receives the chosen one. `readOnly` does not remove them, and the event stays a single button: nothing is nested inside it. If `events` changes while the menu is open, the action receives the event as it is when it runs; the menu closes if the event is gone.

```tsx
<Calendar
  events={events}
  eventActions={(o) => [{name: 'reschedule', label: 'Reschedule', disabled: o.status === 'cancelled'}]}
  onEventAction={(o, name) => openReschedule(o)}
/>
```

- On a device the enabled actions are custom accessibility actions of the event, added to the ones it already has (move, resize, delete). A custom action has no disabled state, so a disabled one is left out. A name of yours never runs a built-in action, even when it is `delete` or `activate`.
- On the web, Shift+F10, the Menu key or a right click on an event opens a menu of its actions, with disabled ones shown as disabled. Arrows move in it; Escape, Tab, a choice or a press outside closes it. Focus returns to the event, unless the press was outside the calendar, where it stays on what was pressed. Enter still opens the event. While such an event has keyboard focus the calendar shows the shortcut, and screen readers read it as the event's description.
- Every view that draws events has them: the time grid and its all-day strip, month, agenda list and timeline. In the month view an event with actions is also a tab stop. The year view draws no event.
- In the month view, a day whose "+N" folds events with actions takes the same ways in: Shift+F10, the Menu key or a right click on the day on the web, and an "Event actions" custom action on a device. They open one menu with a group for each of those events, named by title and time; on a device every item names its event too. Focus returns to the day, and on a device the screen reader moves to the menu's "Event actions" heading and back. Pressing the day does what it did before. A day whose folded events have no actions is unchanged.
- A "+N" chip of the time grid takes the same ways in, and opens the same menu, when its press opens no other view (`views={['week']}`): the press only moves the date there. Where the press opens a day view or the list, the chip has no menu and the events are reached in that view. If a sync removes the chip under its open menu, focus moves to Today when the menu closes.

**What works the same.** All eight views (`day`, `days`, `week`, `workweek`, `month`, `year`, `list`, `timeline`). Controlled or uncontrolled `view`, `date` and events, `onRangeChange`, lazy `loadEvents` with neighbours prefetched, and the persistence hooks with optimistic rollback. `onBeforeEventChange` can veto. Recurring events ask "this / this and following / all". Undo comes through the snackbar and Ctrl+Z on the web. Holidays (BR by default for pt-BR), `businessHours` shading, week numbers, `secondaryTimeZone` (hidden on compact, as on the web), `hideWeekends`, `days`, `density`, `hour12`, `renderEvent` (the pressed, hover and focus layer is drawn over what it returns), `readOnly`, `fab`, `sidebar` (mini month and calendar toggles, on expanded widths), search with the core's `matchQuery`, and quick add with the core's natural-language parser. Below 600 dp the week becomes three days. Dense clusters fold into "+N", which opens the day (or the list, see `views`); the fold also tightens when a column is too narrow for a readable event. `reducedMotion`, or the OS setting through the seam, turns the view slide off.

**Accessibility.** Every event is a button whose name starts with the text the event shows, in the order it shows it (WCAG 2.5.3 Label in Name), then the rest: title, time, date, place, calendar, and status as a word. A time grid block reads "Team standup, 9:00 AM – 9:30 AM, Monday, November 2"; an agenda row, which shows the time first, reads "9:00 AM – 9:30 AM, Team standup, …". The month grid has one roving tab stop. Arrows move a day or a week (mirrored under RTL), Home and End go to the week's edges, PageUp and PageDown turn the month and keep the day, and Enter opens the day, or picks it with `onDaySelect`. In the time grid, arrows move between events, Enter opens one, Alt+arrows move it (`slotMinutes`, or a day), Shift+↑↓ change its duration, and Delete removes it. On a device, where there is no hardware-key event, a screen reader reaches the same edits through custom actions on each event: move later, move earlier, longer, shorter, delete. Moves and creates are announced in a polite live region. Closing the details sheet returns focus to the event. The view picker, the Today button, the sheet actions, Undo and the month's day cells are 48 dp hit areas around a smaller visual, measured in Chrome. They do not rely on `hitSlop`, because react-native-web does not extend the DOM hit area with it. The `IconButton`s (previous, next, zoom, search, close) are the system's own and are 40 dp on the web. They reach 48 only on a device, through `hitSlop`, like every `IconButton` in the library.

**Platform differences (React Native cannot do these, so the native component does not pretend to):**

- **No drag, drag-to-create or drag-resize at pixel precision.** RN has no pointer capture over a scrolling grid, and a pan gesture on the grid fights the scroll. Pressing the grid opens quick add at the pressed slot (snapped to `slotMinutes`). The pressable slot sits under the events as their sibling, and `readOnly` removes it, so no event has a disabled or pressable ancestor. Moves and resizes go through the keyboard (web) or the screen reader's custom actions (device), in `slotMinutes` steps.
- **No hover.** There are no hover cards or hover state layers on a touch device.
- **No Ctrl+wheel zoom.** Zoom uses the toolbar's − and + (medium and expanded widths) and the `+`/`−` keys on the web, between 24 and 144 dp per hour.
- **`persistKey` is accepted and ignored**, because there is no `localStorage`. Persist `view` and `date` yourself through the controlled props.
- **`syncUrl` is accepted and ignored**, because there is no `location.hash`. Drive `view` and `date` from your router.
- **No print**, and **no `.ics` import or export**: there is no file picker or download. `CalendarCore.toICS` and `parseICS` remain available for an app that has a share sheet.
- **`renderEvent`** draws time-grid blocks, agenda rows (where it replaces the content beside the time) and resource bars (with `short: true`), not month chips or the all-day strip. The button keeps the event's own name, so draw a marker as a shape or an icon rather than as extra words. An agenda row passes `short: false` and no view name, and sits on the plain surface, not on the event's color, so use colors that read on both. A `busyOnly` event reaches the renderer with all its fields, in the grid, the agenda and the resource bars: the renderer has to mask it (show only Busy). Do not give the content a `zIndex` of 1 or more, or it covers the pressed layer and the focus ring.
- **No `prefers-contrast` media query.** Pass a high-contrast scheme through the theme instead.
- **`className`** reaches the element only under react-native-web.
- **A block title takes a second line only when the time still fits below it** (about 64 dp at the default font size), so a one-hour block keeps one line.
- **Short events are drawn at least 48 dp tall** in the time grid (`minEventHeight`, grown with the font size setting) wherever their columns fit, so a block can cover more time than its event lasts. Events that would then be drawn over each other sit side by side, and a block at the end of the day moves up to stay inside it. Where a column has no room for them side by side (typically the week on a phone or small tablet), that group of events keeps the old minimum of one title line (24 dp at the default font size) rather than folding into "+N". With a larger font size setting the hours of the time grid grow by the same factor, so those title lines still stack and the grid scrolls further. A block that fills its slot leaves a 2 dp strip of surface at its bottom, inside the touch target, so events in a row do not touch; a selected or tentative event keeps its outline instead. The all-day strip, month chips and resource bars are smaller than 48 dp, and so are the year heat map's day cells (twelve months on one screen). Each month's name is a 48 dp button that opens the month.

**Not ported yet (scope, not platform):** the full event editor form (title, start and end fields, repeat picker, guests, visibility), the "go to date" field (`G`), "next free slot" (`F`), the keyboard-shortcut help dialog (`?`), multi-select with Shift, redo, the "happening now / next" summary in the sidebar, and the virtualised timeline (the native timeline renders every resource row). Today an app opens its own editor from `onEventClick`, or edits through `events`/`onEventsChange`.

**Icons used:** `chevron_left`, `chevron_right`, `add`, `remove`, `search`, `close`, `check`, `schedule`, `event_repeat`, `person_pin_circle`, `calendar_month`, `info`, `lock`. An app that subsets Material Symbols needs these.

**Not run on a device yet:** the custom accessibility actions (including those of `eventActions`), `AccessibilityInfo` reduced motion, and a full Metro bundle on iOS or Android. They are written to the RN API and type-check, but only the react-native-web path was exercised.

**Tests:** `native/components/expressive/Calendar.test.js` runs under Vitest with `react-native-web` and `react-dom`, in an app whose `rn.jsx` is the one-line `export * from 'react-native'` (it mocks `react-native` with `react-native-web` and reads RNW's inline styles). It does not run against the design project's DOM-shim `rn.jsx`. It covers the month grid, every view, `weekStart`/`firstDayOfWeek`, locale, colour roles in light and dark, view switching, selection, quick add, veto, recurring delete scope, rollback and lazy loading.
