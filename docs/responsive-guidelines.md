# Responsive guidelines

Checklist for making any component work on phone, tablet and desktop, on the web and on device. The Calendar (`src/components/expressive/Calendar.tsx`) is the reference implementation.

## 1. Window size classes (Material 3)

| Class | Width | Typical device |
| --- | --- | --- |
| Compact | below 600 dp | phone, portrait |
| Medium | 600 to 839 dp | tablet, phone landscape, foldable |
| Expanded | 840 dp and above | desktop, large tablet |

Use one pure helper (`sizeClass(width)` in `src/calendar/size-class.js`) so the thresholds are tested once and never retyped.

## 2. Measure the container, not the viewport

- Read the width from `onLayout` of the component root; use `Dimensions` only for the first paint.
- Do not use CSS media queries or `window.innerWidth`: they break on native and inside side panels or iframes.
- Pass the measured width down to views as a prop; do not let each child measure itself.
- Default `height` to a value the host can override with `'100%'`. A fixed 640 or 720 overflows a phone. Stories for phones use `height: '100%'`.

## 3. Layout per class

- Compact: one column, full width, no horizontal page overflow. Prefer agenda, day or 3-day views over dense grids. Replace clipped text with dots, counts or icons.
- Medium: the same content with more columns; hide secondary panels.
- Expanded: side panels (mini month, filters) and multi-column content.
- Horizontal scroll is allowed only inside a clearly scrollable strip (chips, timeline), never for the page.

## 4. Touch targets and input

- Touch target at least 48 dp. A 40 dp visual control needs `hitSlop` (see `IconButton`).
- Support swipe where it is the natural gesture (previous/next period), with a button alternative. Mirror it in RTL.
- Keep keyboard parity: roving focus, visible focus ring, same actions as touch.

## 5. Text and scaling

- Use the theme `typescale`; never hard-code font sizes.
- Test with font scale 1.3 and 2.0: labels must wrap or ellipsize, never overlap or clip controls.
- Minimum body text 12 sp; avoid text that only appears on hover.

## 6. Safe areas and orientation

- On device wrap full-screen surfaces in the host's safe-area insets; the component takes padding from the host rather than reading insets itself.
- Landscape phones are usually medium: do not assume compact means portrait.
- Overlays (sheets, dialogs) must fit 320 x 568 and use full width on compact, a centered max width of about 560 dp otherwise.

## 7. Verification

- Add one story per class (phone, tablet, desktop) using Storybook viewport globals (`mobile1`, `tablet`, `desktop`).
- Check 360x640, 390x844, 768x1024 and 1280x800: no horizontal page scroll, console clean, light and dark, RTL.
- Put pure sizing or gesture logic in a React-free file with `node:test` tests.

## Components likely problematic on mobile

Rough list seen from the Calendar neighborhood, not yet audited:

- Fixed-height or fixed-width demos in stories (many stories use a fixed `height` or padding of 24 around the story).
- Navigation drawers and rails: need compact behavior (modal drawer or bottom bar).
- Data tables and charts: wide content with no compact fallback.
- DatePicker and TimePicker dialogs: size against 320 dp width and landscape.
- Segmented buttons and chip rows with many items: need an explicit scroll or wrap strategy.
- Sliders and range controls: thumb and track targets near 48 dp.
- Snackbars and FABs positioned with fixed offsets: collide with safe areas and each other.
