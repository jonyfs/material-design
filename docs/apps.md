# Apps in Storybook

Mini "complete applications" under `Apps/<Name>`: each simulates a business model with several navigable sections, works on phone, tablet and desktop, and is built from this library's components so visitors can learn by example. The 20 planned apps, their batches and the component coverage matrix are in [apps-research.md](apps-research.md). The reference implementation is `src/apps/neobank`.

## Folder layout

```
src/apps/<slug>/
  App.tsx              # exports <Name>App; declares sections, detail screens, initial state
  data.ts              # fixtures built from src/apps/_shared fixtures
  screens/*.tsx        # one file per section or detail screen
  <Name>.stories.tsx   # title 'Apps/<Name>', Default story, tags ['autodocs']
```

Shared code lives in `src/apps/_shared` (import from `../_shared`):

| Export | Purpose |
| --- | --- |
| `AppShell({name, sections, screens, initialState, width})` | Adaptive navigation: compact = top app bar + NavigationBar (FAB floats above); medium = WideNavigationRail; expanded (840+) = permanent NavigationDrawer and list-detail pane. Measures its own container width. |
| `AppSection` | `{id, label, icon, badge?, screen, title?, fab?, actions?}`; `icon` is a Material Symbols name. |
| `useAppNav()` | `{section, route, layout, canGoBack, select, push, back, replace}`. `push({screen, params, title})` opens a detail: full screen on compact and medium, right pane on expanded. Each section keeps its own stack. Escape or Alt+Left goes back. |
| `useAppState<S, R>(selector?)` | Returns `[value, setState, store]`. One store per app instance, seeded by `initialState`. Selectors must return stable references. |
| `ScreenScroll`, `SectionTitle`, `Grid`, `Placeholder` | Screen scaffolding. `Grid` measures its own width, so it works in a narrow pane. `Placeholder` is a token-colored SVG image (no external images). |
| `fixtures` | Seeded generators: `rng, pick, int, amount, money, person, people, company, address, daysFromAnchor, formatDay, formatTime, relativeDay`. "Today" is fixed at 2026-06-15; never use `Date.now()`. |
| `AppFrame`, `appArgs`, `appArgTypes`, `appParameters` | Story helpers: `device` arg (`auto`, `phone` 360x640, `tablet` 768x1024, `desktop` 1280x800) and viewport presets. Theme, mode and contrast follow the toolbar. |

Pure logic (`layout.js`, `nav-core.js`, `store-core.js`, `fixtures-core.js`) is CommonJS with `node:test` tests next to it. Add new pure helpers the same way, test first, and append the test file to the `test` script.

## Story template

```tsx
const meta = {
  title: 'Apps/<Name>', tags: ['autodocs'],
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
- Every interactive element has an accessible name; icon-only buttons need `accessibilityLabel`. Do not rely on color alone.
- Copy follows the M3 writing guidance: sentence case, short verbs on buttons ("Send money"), no exclamation marks, errors say what to do next.
- A control must change something: wire it to `useAppState` or drop it.
- Screens must not depend on the shell width. Use `Grid` or `onLayout`, not `useWindowDimensions`, inside screens.
- Touch targets are at least 48dp; no horizontal page overflow at 360 wide.
- Update the coverage table in `apps-research.md` if the component list of an app changes.
