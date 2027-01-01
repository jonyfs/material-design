# Apps in Storybook

Mini "complete applications" under `Apps/<Name>`: each simulates a business model with several navigable sections, works on phone, tablet and desktop, and is built from this library's components so visitors can learn by example. The 20 planned apps, their batches and the component coverage matrix are in [apps-research.md](apps-research.md). The reference implementation is `src/apps/neobank`.

## Folder layout

```
src/apps/<slug>/
  App.tsx              # exports <Name>App; declares sections, detail screens, initial state
  data.ts              # fixtures built from src/apps/_shared fixtures
  screens/*.tsx        # one file per section or detail screen
  <Name>.stories.tsx   # title 'Apps/<Name>', Default story
```

Shared code lives in `src/apps/_shared` (import from `../_shared`):

| Export | Purpose |
| --- | --- |
| `AppShell({name, sections, screens, initialState, width})` | Throws a clear error for no sections, more than 5, duplicate or empty ids, or a section without `screen`. Adaptive navigation: compact = top app bar + NavigationBar (FAB floats above); medium = WideNavigationRail; expanded (840+) = permanent NavigationDrawer and list-detail pane. Measures its own container width. One section draws no navigation. `section`/`onSectionChange` and `route`/`onRouteChange` (with `defaultSection`, `defaultRoute`) let the app keep the place, for example in the URL; `onRouteChange(route, section)` names the route's section, one press on a destination can call both callbacks, and both values should be set in one update. A route the app changes while focus is elsewhere on the page leaves focus there. `labels` renames Back, Close detail and the badges. |
| `AppSection` | `{id, label, icon, badge?, screen, title?, fab?, actions?}`; `icon` is a Material Symbols name. |
| `useAppNav()` | `{section, route, layout, canGoBack, select, push, back, replace}`. `push({screen, params, title})` opens a detail: full screen on compact and medium, right pane on expanded; it throws if `screen` is not registered in `screens`, so `canGoBack` never points at an invisible route. Each section keeps its own stack. Focus moves to the detail on push and returns to the invoking element on back (web), or to the section's title when that element is gone. The section stays mounted while a detail is open, so its scroll position survives. Escape or Alt+Left goes back (web), except when the key comes from an input, textarea, select, contenteditable or combobox, from inside an open dialog, menu or listbox, or after another widget already handled it. |
| `useAppState<S, R>(selector?)` | Returns `[value, setState, store]`. One store per app instance, seeded by `initialState`. A selector may return a fresh object or array: the result keeps its reference while it is shallow-equal to the previous one (pass `isEqual` for a deeper compare). While a pushed detail fades out, its `value` stays what it last showed, so a cleanup or timer in a detail must write with an updater, `setState((s) => ...)`: a patch built from `value` would undo newer writes. `actions` and `fab` `onPress` receive the `AppNav`. |
| `fixtures` | Seeded generators: `rng, pick, int, amount, money, person, people, company, address, daysFromAnchor, formatDay, formatTime, relativeDay`. "Today" is fixed at 2026-06-15; do not use `Date.now()` for data or render output (a timer started inside a press handler is the one exception, see Accessibility status). |
| `countLabel(n, singular, plural?)` | A count with its noun: `1 visit`, `3 visits`. Pass `plural` for an irregular noun (`person`, `people`) or a phrase whose verb changes (`shipment needs`, `shipments need`). Use it wherever a count can be 1. |
| `ScreenScroll`, `SectionTitle`, `Grid`, `Placeholder` | Screen scaffolding. `Grid` measures its own width, so it works in a narrow pane, and it keeps its items mounted (with the last measured width) while its section is hidden behind a pushed detail, so focus returns to the opener on back (before the first measure the items are mounted but invisible, so there is no stacked first paint); do not copy local grid workarounds. `ScreenScroll` takes `label` for a screen that can hold nothing focusable: while it overflows, the area takes a tab stop with that name, so a keyboard can scroll it. `Placeholder` is a token-colored SVG image (no external images). |
| `AppFrame`, `appArgs`, `appArgTypes`, `appParameters` | Story helpers: `device` arg (`auto`, `phone` 360x640, `tablet` 768x1024, `desktop` 1280x800) and viewport presets. Theme, mode and contrast follow the toolbar. |

Shell rules worth knowing:

- `fab.onPress(nav: AppNav)` and `actions[].onPress(nav: AppNav)` both receive the navigation API, so a button can `nav.push(...)` or `nav.select(...)` without a hook.
- `actions` are hidden while a detail is pushed full screen (compact and medium); the detail owns the app bar then. On expanded layouts the detail is a side pane and the section's actions stay.
- The `fab` is hidden while any route is open (`route` is set), in every layout, so it never floats over a detail.
- `validateShell` throws in production builds too, not only in development. A bad `sections` array (0 or 1 sections, more than 5, empty or duplicate ids, missing `screen`) cannot be rendered into a coherent navigation, so failing at once with a clear message beats a blank or half-working app that only a release build would show.

Pure logic (`layout.js`, `nav-core.js`, `store-core.js`, `fixtures-core.js`, `keys.js`, `validate.js`, `select-core.js`, `grid-core.js`, `count-core.js`) is ES modules (a default export and named exports, so `vite dev` can serve them) with `node:test` tests next to it. Add new pure helpers the same way, test first: `pnpm test` discovers every `src/**/*.test.js` by glob, so no `package.json` edit is needed.

## Web-first, native-ready status

The apps are built and verified on the web (Storybook with react-native-web). Nothing has been run on a device or simulator. What is web-only today:

| Part | Web | Native |
| --- | --- | --- |
| Safe-area padding (notch, home indicator) | CSS `env(safe-area-inset-*)`, applied through `webStyle()` | Not applied: wrap the app in a safe-area view of your choice |
| Keyboard back (Escape, Alt+Left) | `onKeyDown` on the root, attached only on web | Android's hardware back (`useDismissOnBack`): closes the pushed detail or the detail pane, after any dialog over it; at a section root the press is left to your navigator or the system |
| Focus on push and back | Moves DOM focus (`activeNode`, `focusNode` in `focus.ts`) | No-op: screen-reader focus is not moved |
| `AppFrame` `device="auto"` | `calc(100vh - 48px)` | `flex: 1` of the parent |
| Layout, navigation state, store, fixtures, screens | Shared | Plain React Native primitives from `src/rn`; same code |

Treat any new web-only style or DOM call the same way: guard it with `Platform.OS === 'web'` and add a row here.

## Accessibility status

Measured with axe-core 4.14.1 on the five Neobank sections: 360 wide light and dark, 1280 wide light and 1280 wide dark with high contrast. The app-owned parts are clean; what remains comes from library components or the Storybook iframe:

- Library gaps, not fixed here: `Switch` exposes `role="switch"` without `aria-checked` (axe `aria-required-attr`, critical, on Cards and Profile); the inline `Banner` no longer renders `role="region"` (it is `status` or `alert` now, fixed with the story tests). Fix the rest in the component, with its own test, not in an app.
- Storybook iframe rules (`landmark-one-main`, `page-has-heading-one`, `region`) come from the story page, not the app.
- Touch targets: library controls are below 48dp. Measured at 360: `Button` size `s` 40px high, `SegmentedButton` 40px, `IconButton` 40x40 (extended by `hitSlop` to a 48 target), `Switch` 52x32 (`hitSlop` 8), `Chip` 32px. The apps own these choices: primary actions use `Button size="m"` (56px) and contact buttons are 72px wide. Library minimum sizes are tracked as library debt.
- More library gaps found by the batch A apps (Fork & Go, Echo Cast, Plate Plan, Paw Pal), all measured with axe 4.14.1 at 360 wide in light, dark and high contrast: `Rating` (interactive) and `NumberStepper` and `Slider` expose a slider role without `aria-valuenow`; `NumberStepper` also nests buttons in the slider (`nested-interactive`); `Carousel` has the same list-children problem; `WeekStrip` day buttons are named with the spoken date while the visible text is "Mon 15" (`label-content-name-mismatch`); `Select` is named by its label while it shows the chosen value (same rule); `ChipInput` remove buttons are 16x16.
- `Grid` keeps its items while a detail is pushed (fixed in the shared code); the batch A apps use it directly and focus returns to the element that opened the detail at 360, 768 and 1280.
- `LinearWavyProgress` and the shared rn shim expose no progress value (`accessibilityValue` is not mapped). Echo Cast wraps it in `Wavy` (`ui.tsx`): one progressbar with `aria-valuemin`, `aria-valuemax` and `aria-valuenow`, the component's own inner bar hidden.
- The shell hides its `fab` (unmounts it) while a screen is open, so the element that pushed the screen is gone when the screen closes and focus falls back to the page. Paw Pal draws Add pet and Add task as a `Fab` inside the screen (the section stays mounted while a screen is open), and focus returns to it with Escape and with Back at 360, 768 and 1280. Fixing it in the shell (keep the fab mounted and hide it) is a small change in `AppShell.tsx`, left to a shell PR.
- `Accordion` starts an `Animated` timing with `useNativeDriver: true`, which logs one react-native-web warning the first time it opens (Plate Plan Pantry and recipe detail). The apps cannot configure it.
- App-owned labels that sit next to a control (Radio, Checkbox rows) are hidden from the accessibility tree and the control carries the name (`Choice` in each app's `ui.tsx`); decorative Avatars are wrapped in `Deco` for the same reason.
- Batch B (Telehealth, Fitness, Language learning, Event ticketing, Coworking): axe 4.14.1 at 360 and 1280 wide, colour contrast in high contrast light and in dark with high contrast, overflow at 320, 360, 768, 1280 and 1920, RTL overflow. No app-owned violations remain; what is left is library gaps, not fixed here: `Switch`, `Slider`, `NumberStepper` (role slider, also nested-interactive), `ServiceSelect` (role checkbox) and `TimeSlotPicker` (role radio) lack `aria-checked` or `aria-valuenow`; `Carousel` renders `ul` with non-`li` children; `AppointmentCard`, `Carousel` items, `Select` and `Grade` rows set an `aria-label` that does not contain the visible text; a navigation item with a badge (for example `Review` or `Messages` with a count) has a name without the badge text; `BottomSheet` dialog and `Countdown` progressbar have no accessible name; `OTPInput` logs `Invalid style property "direction"` on web and `Accordion` logs the `useNativeDriver` warning.
- `CircularProgress` is a spinner unless it is given `renderArc`: a determinate ring needs the `renderArc` prop (Pulse Track draws it with `react-native-svg` in `fitness/ring.tsx`) and its own `progressbar` semantics with the value. `DatePicker` marks "today" with the real clock.
- The shell `fab` of a section renders in all three navigation modes: floating above the bar on compact, in the rail header on medium and under the drawer on expanded. It is hidden while any detail is open.
- `Countdown` counts wall-clock seconds, so a timer (Pulse Track rest timer, Lingo Lane timed round, Gate Pass seat hold) may read the clock inside the press handler that starts it. Nothing else reads the clock: all fixtures stay on the fixed anchor.
- Not measured: the open `Snackbar` on Pay, screen-reader output, Tab order with real key events, RTL visuals.

## Story template

```tsx
const meta = {
  title: 'Apps/<Name>',
  parameters: appParameters, argTypes: appArgTypes, args: appArgs,
  render: (args: {device: Device}) => <AppFrame device={args.device}><NameApp /></AppFrame>,
} satisfies Meta<{device: Device}>;
export const Default: Story = {};
```

## Rules

- English only, including data, labels and comments. No non-English text in stories or sample data.
- Fictional data only: names from `fixtures`, `example.com` style domains, invented company names. No real people, brands, logos or product names, and no Google Sans.
- No external images, fonts or CDN. Use `Placeholder`, `Avatar` and `Icon`.
- Import platform primitives from `src/rn`, `src/svg`, `src/blur`, never from `react-native` in app code.
- Text colors come from `useTheme()`; test every app in dark mode and high contrast.
- Every interactive element has an accessible name that contains its visible text (axe `label-content-name-mismatch`); icon-only buttons need `accessibilityLabel`. Do not rely on color alone.
- Copy follows the M3 writing guidance: sentence case, short verbs on buttons ("Send money"), no exclamation marks, errors say what to do next.
- A control must change something visible: wire it to `useAppState` or drop it. An action that opens a screen, a toggle that changes a chart, and an Undo that reverts all count; a button with an empty handler does not.
- Screens must not depend on the shell width. Use `Grid` or `onLayout`, not `useWindowDimensions`, inside screens.
- Touch targets the app owns are at least 48dp (use `Button size="m"` for primary actions); library controls follow their own size, see the accessibility status above. No horizontal page overflow at 360 wide.
- Update the coverage table in `apps-research.md` if the component list of an app changes.
- A snackbar with Undo belongs to one screen and one action: keep `toast: {screen, msg, undo?}` in the app state (see `coworking/toast.tsx`), show it only on its screen, drop it when that screen unmounts, and make Undo revert exactly that action and do nothing if the item is no longer in the expected state. Never share one `snack` string with a separate `undoId` or `lastAdded`.

## Batch C notes (Energy, Investing, Smart home (Hearth Hub), Logistics, Project management)

`Deco`, `Panel`, `ScrubStrip` and `WithOverlay` live in `_shared` (`extras.tsx`). Shell tab badges are static in `AppShell`, so Batch C shows none rather than a fake count; a derived badge needs shell support.

Slugs: `energy`, `investing`, `smarthome`, `logistics`, `taskboard` (story titles `Apps/Energy dashboard`, `Apps/Investing`, `Apps/Smart home`, `Apps/Logistics tracking`, `Apps/Project management`). Each has a pure `logic.js` with a `logic.test.js`, a `package.json` with `{"type": "commonjs"}` (the repo root is ESM), and bridges it with the same `unwrap` interop as `_shared/core.ts`.

Patterns worth copying:

- A screen with a dialog, side sheet or command palette renders the overlay as a sibling of `ScreenScroll` (`WithOverlay` in `_shared`), so the scrim covers the whole screen instead of the scrolled content.
- Do not put a Switch or an IconButton inside a `ListItem` that has `onPress` (axe `nested-interactive`). Keep the row passive and add an explicit "Open" IconButton next to the control.
- Decorative avatars and icons are wrapped in `Deco` (`_shared`) (`aria-hidden`) so a row's accessible name equals its visible text. No leading-space trick.
- Charts have a visible one-line summary plus an `accessibilityLabel`. `ScrubStrip` (`_shared`) puts a `ChartTooltip` on keyboard-reachable blocks under a chart, because the charts do not take a selection callback.
- Investing is simulated: every screen with prices or orders says "Demo data, not financial advice", codes look like `CW-01` (no real ticker format), and order buttons say "simulated".

Library and shell gaps found (not fixed here):

- `Switch`: `role="switch"` without `aria-checked` (known). `NumberStepper` and `RangeSlider`: `role="slider"` without `aria-valuenow`. `Grade`: `role="table"` and `row` with button children (`aria-required-children`, `aria-required-parent`). `Select`: name is the label, visible text is the value (`label-content-name-mismatch`). `NumberStepper` slider contains focusable buttons (`nested-interactive`).
- Some futurist/expressive components log `Animated: useNativeDriver is not supported` once per load on web (seen on Smart home).
- Shell: a `fab` renders its label vertically in the medium `WideNavigationRail` (768 wide), so Board and Automations use an in-screen "New" button instead.
- `DatePicker` highlights the device's date unless it is given `today`; the apps pass `month` and `year` but not `today`, so the highlight can differ from the fixed 2026-06-15.
- `scripts/apps-coverage.mjs` no longer counts `ChartAxis` and `StoryText` (helpers, not components), so `--check` is green.

## Ledgerline ERP (flagship)

`src/apps/ledgerline` is a single app that covers the whole library: 112 of the 116 components are imported by its own code, and the other 4 (NavigationBar, WideNavigationRail, NavigationDrawer, ChartTooltip) are rendered by the shared shell or a shared helper and listed as exempt in the coverage file: sign-in flow, five shell sections, a seeded live simulation (`sim-core.js`) and a control room. Plan, invariants and gaps are in [apps/ledgerline-plan.md](apps/ledgerline-plan.md); the component-by-screen table is generated into [apps/ledgerline-coverage.md](apps/ledgerline-coverage.md) by `node scripts/apps-coverage.mjs --app ledgerline`, and `--check` fails if a component is dropped.

### Ledgerline verification notes and library gaps

Measured with axe-core 4.14.1 (settled 1.9 s per view) on all 21 section views at 360 wide, and in dark with high contrast at 1280 wide; Neobank at 360 gives only `aria-allowed-role` (Banner). Ledgerline's app-owned violations were fixed (unnamed Switch, Checkbox and Radio, unnamed progress bars, text without a theme colour). What is left comes from library components, not fixed here:

- `Grade` (`role="table"`): `aria-required-parent` on rows and `aria-required-children`; `AvatarGroup` is a `ul` with non-`li` children; `Select`, `Grade` rows and `WeekStrip` labels do not contain their visible text (`label-content-name-mismatch`); `NumberStepper` is a slider without `aria-valuenow` that nests buttons; `Banner` uses `role="region"` on a `section` and repeats it (`landmark-unique`).
- Touch targets below 48dp (library): `IconButton` 40, `Chip` 32, `Checkbox` 40, `SplitButton` 40, `SegmentedButton` 40, `Grade` rows 44, `Calendar` event chips, and the shared `ScrubStrip` hit areas 31 wide. Every app-owned `Button` is `size="m"` (56). Rows that hold a `Checkbox` or `Radio` are 48 high but the control itself is 40.
- `OTPInput` logs `Invalid style property "direction"` on web; several expressive and futurist components log the `useNativeDriver` warning once per load.
- `WeekStrip` and `Grade` default to a pt-BR locale: pass `locale="en-US"`. `Calendar` and `DatePicker` highlight today from the real clock unless given `now` or `today`.
- `GlassSurface` `layer` stacks surfaces with a negative margin and an offset; do not use it for a side-by-side row.
- `MaskedField` has no generic tax-id or EIN format.

## Barber Suite (flagship, client view)

`src/apps/barbershop` (story title `Apps/Barber Suite`) is one app with four roles and six invented barbershops. The data engine (51 tables, six tenants, about 15.8 thousand appointments, lazy per tenant) is described in [barber-suite.md](barber-suite.md); this change adds the UI for the client role: Home, Book, Visits, Club and You, plus pushed screens (visit detail, shop page, notifications) and overlays (switcher sheet, waitlist offer, cancel dialog with the fee). The barber role is built (Today, Week, Queue, Clients and Me); the owner and front desk roles show an honest placeholder until their change lands.

Patterns worth copying:

- The role gate and the shop switch sit OUTSIDE the `AppShell` (the shell allows 2 to 5 sections and a role changes the sections), and the shell is rebuilt with a `key` per shop. A nested `ThemeProvider` reads `mode` and `contrast` from the outer theme, otherwise it falls back to the OS and loses the Storybook toolbar; load the variant engine (`loadVariantEngine`) with the data so the nested provider does not paint the default scheme first. Per-tenant shape and type go through a `ThemeContext` value on top of the provider.
- The dataset is immutable (`queries.js` memoises on it): session changes are an overlay in `useAppState` fed back to the engine as `holds`. A toast with Undo is scoped to one screen (`useToast`).
- A custom pressable needs the library state layer and keyboard ring: `Tap` in `ui.tsx` wraps `Pressable` with `StateLayer`. A bare `Pressable` has neither (the `FocusRingsInShell` sweep only counts hosts that carry the ring).
- Absolutely positioned art needs a box: `Deco` is an auto-height wrapper, so use `DecoFill` for a layer that fills its parent.
- `ServiceSelect` takes `currency`, `WeekStrip` and `TimeSlotPicker` take `locale="en-US"` (their defaults are pt-BR and BRL). `AppointmentCard` has its own status vocabulary, mapped by `ui.cardStatus`.
- Long lists use `FlatList` (the shop page lists several hundred reviews).

Library gaps found (not fixed here):

- `ServiceSelect` rows (`role="checkbox"`) do not toggle on Space, only on Enter.
- `AppointmentCard` leaves the client name a column under 60dp wide on a 360dp phone (time, name, price and status share one row), so the app draws a compact row below 480dp.
- There is no public pressable surface with a state layer and focus ring: apps reach into `components/StateLayer`.
- `Countdown` reads the real clock, so it is only used for timers started by a press (the 5 minute hold, the offer window).

## Batch D notes

Deal Desk (`crm`), Hire Harbor (`hr`), Table Top (`pos`), Maple Door (`homes`) and Trip Loom (`travel`). Each keeps its pure logic in `<slug>-core.js` with node:test tests (money in integer cents, undo state with monotonic counters and a scope per screen). Section badges cannot derive from app state (`AppSection.badge` is static), so these apps show live counts inside screens instead. Section labels `Talent` and `Loan` are short so they fit the bar at 320; their screen titles are Candidates-style and Mortgage.

More Ledgerline findings (axe 4.14.1, library components, not fixed here): `ColorSwatchPicker` is a radiogroup whose swatches lack a required attribute (`aria-required-attr` on Admin, Settings and on the product detail); the invoice detail table (`Grade`) fails `aria-required-children` and `aria-required-parent`; `NumberStepper` is a slider without `aria-valuenow`. The `OTPInput` `Invalid style property "direction"` error is logged by the Vite dev server on loading the Live and SignIn stories (it does not appear in the production static build); the `Animated: useNativeDriver` warning is logged once per load. The permission checkboxes in Admin, Users are display-only and labelled so.
