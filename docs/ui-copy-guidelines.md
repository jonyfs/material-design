# UI copy and layout guidelines

Short rules for every component in this library. Reference implementation: `src/calendar/calendar-copy.js` and the `CAL_STRINGS` dictionaries.

## Where strings live

- One dictionary per component (`CAL_STRINGS` style), English defaults, keyed by role (`save`, `reverted`), never inline in JSX.
- Every component accepts a `labels` prop. Merge with `mergeLabels(defaults, labels)`: `null`, `undefined` and wrong types fall back to the default; an explicit `''` is a deliberate blank and blanks the label.
- Formatter keys take numbers or names and return the full sentence (`more: n => '+' + n + ' more'`), so other locales can reorder words.

## Writing rules

1. Sentence case everywhere: "New event", "Work week", never "New Event".
2. Actions are verbs: "Save", "Delete", "Undo", "Add event". No "OK", "Yes", "Submit".
3. Name the object when two actions can be confused: "Previous period", not "Previous".
4. One term per concept. Event (not appointment), calendar, guest. Do not mix.
5. Plurals and counts are formatted (`1 event`, `2 events`); never "event(s)".
6. Dates and times come from `Intl`, never hand-built. Drop the year on compact widths when it is the current year (`compactTitle`).
7. No ellipsis on critical text (titles, dates, times, errors, action labels): wrap it or scroll. Ellipsis is allowed only for secondary text, always with the full text available (long press, details, or the accessible name).
8. A trailing ellipsis means "in progress" ("Loading events…"), never truncation.

## Messages

- Snackbar: past tense, 3 to 8 words, no period ("Event deleted"), optional single action ("Undo").
- Error: say what failed, then what happened to the user's data, then what to do. "Could not save the change. It was reverted." Max 2 sentences, no codes, no blame.
- Empty state: a title that says what is missing ("No events to show") and one line saying what to do next. The hint must be true on touch and pointer devices (no "click").
- Loading: name the thing ("Loading events…"). On a phone toolbar use an icon with the same accessible name.

## Max lengths

| Element | Max | If longer |
| --- | --- | --- |
| Button / chip label | 20 characters | shorten the word, do not truncate |
| Toolbar title | 1 line wide, 2 lines on compact | wrap, drop the year |
| Snackbar | 2 lines | shorten |
| Dialog or sheet title | 3 lines | wrap |
| Event / item title | unlimited | wrap or 2 line clamp in dense grids, full text in details |

## Accessible names

- A visible label is part of the accessible name, in the same order ("Today, Thursday, November 12, 2026" starts with "Today").
- Icon-only controls need an `accessibilityLabel` that is a verb or a clear noun ("Search events", "Zoom in").
- Non-interactive elements with a label need a role (`img`, `status`), otherwise axe flags `aria-prohibited-attr`.
- Known gap: grid cells whose visible text is split across sibling elements ("Thu" and "12") still trigger `label-content-name-mismatch`.

## Layout, so nothing overlaps

- Text containers in a row get `flex: 1` and `minWidth: 0`; a row of controls wraps (`flexWrap`) before it clips.
- Touch targets are 48dp (`size={48}` on `IconButton`; web does not extend `hitSlop`). Grid cells that cannot be 48dp (time grid events) must still be keyboard and screen reader reachable.
- Floating buttons reserve space: scrollers add `bottomInset(fabShown)` padding, snackbars sit beside the FAB (`end: 88`) or full width when there is none.
- Sheets and dialogs cap at 85% height and scroll their content; action rows wrap.
- Every component has stories for: long title, many items, narrow width (320), RTL, dark, empty.
