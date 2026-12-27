# Vendoring components

Some apps copy components out of `src/` into their own tree instead of installing a package. This page is
the contract for those consumers: what you may rely on, what you must copy, and the TypeScript settings the
library is checked against. It is enforced by `pnpm check:vendoring` and `scripts/vendoring.test.mjs`.

## What to copy

A component imports its platform primitives only from the seam files, never from `react-native` directly
(type-only imports from `react-native` are allowed, they are erased). Copy the seams next to the components,
keeping the relative layout (`src/components/<group>/X.tsx` reaches them as `'../../rn'`):

| Seam file | Provides |
| --- | --- |
| `rn.ts` | `export * from 'react-native'` plus the five hooks React Native lacks: `prefersReducedMotion`, `useReducedMotion`, `useModalFocus`, `useParentBackground`, `useRovingFocus` |
| `a11y.ts` | Implementation of those hooks (imported by `rn.ts`) |
| `svg.ts` | `react-native-svg` re-exports used by `MaterialShape` (and `Avatar` through it), `LinearWavyProgress`, `LoadingIndicator` |
| `blur.tsx` | `BlurView` and `hasNativeBlur` for `GlassSurface`; a translucent `View` by default, replace it to use a native blur |
| `rtl.ts` | `isRtlElement(el, flag)` and `elementDirection(el)`: the computed `direction` of a DOM element, so arrow keys mirror under `dir="rtl"` even with the React Native flag off; the flag is the fallback without a DOM |
| `webStyle.ts` | `webStyle`, `webProps`, `WebStyle`, `KeyEvent`: the one place web-only style keys and props are widened |

Also copy `src/theme/` (`ThemeContext.jsx` at minimum, plus `tokens.js` and `typeface.js`), except `src/theme/catalogue-node.js` (and every `*.test.*` and `*.stories.*` file; stories need Storybook packages): it reads the colour catalogue with `node:fs`, `node:crypto` and `node:url` for tests and scripts, the app never imports it, and without Node types it fails to compile and any shared helper the component
imports, such as `src/components/StateLayer.jsx`, `src/isDev.js` (the development flag the warn-once messages
use; it reads `process.env.NODE_ENV`, then `__DEV__`, and needs no Node types) and `src/fontScale.js`. Follow its imports; there are no deep imports into anything
that is not listed here or sits beside the component.

Copy, and update, `components/expressive/ButtonGroup.tsx`, `components/expressive/ToggleButton.tsx` and
`components/buttons/groupItem.ts` together. They share the context that carries a group's size, corners and
selection, so an older copy of one does not work fully with newer copies of the others.

### Files a consumer copies besides components and theme

The complete set the resolver copies besides `src/components` and `src/theme` (a test fails when this list and the
resolver disagree; `pnpm check:vendoring --list` prints it). Skip `src/theme/catalogue-node.js`, see above.

- Seams and their helpers: `src/rn.ts`, `src/a11y.ts`, `src/a11y-core.js`, `src/reducedMotion.ts`, `src/rnText.tsx`, `src/rnPressable.tsx`, `src/keyboardFocus.js`, `src/svg.ts`, `src/blur.tsx`, `src/webStyle.ts`, `src/rn-web.d.ts`
- Shared helpers: `src/rtl.ts`, `src/fontScale.js`, `src/isDev.js`, `src/calendar/calendar-copy.js`, `src/calendar/calendar-core.js`, `src/calendar/event-actions.js`, `src/calendar/size-class.js`, `src/calendar/view-choice.js`
- Repository files the theme code imports, copied at the same relative path: `tokens/_hct.js`, `tokens/dynamic-color.js`

`rn-web.d.ts` is an ambient declaration file: nothing imports it, so a consumer who copies it must also list it in the `include` (or `files`) of their tsconfig, or props such as `focusRing`, `onHoverIn` and `onClick` do not type-check. The check does the same: it is a root of the clean project. Other `.d.ts` files next to components are typings of a sibling `.js` file and are found through the import, so they are not roots.

## Rules you may rely on

- Seam imports are extensionless (`'../../rn'`). They compile with or without `allowImportingTsExtensions`.
- Components never import values from `react-native` or `react-native-svg` directly; replace a seam file and the whole copy follows.
- Every public component has a sibling contract in `docs/components/<Name>/<Name>.d.ts`. The `.d.ts` files are
  self-contained apart from `react` types and each other, and are what the public surface is checked against.

## Peer dependencies

| Package | Range |
| --- | --- |
| `react` | `^19.3.0` |
| `react-native` | `>=0.88.0` |
| `react-native-svg` | `>=15.0.0` |

The `.d.ts` files use `import('react').JSX.Element`, because React 19 types no longer declare a global `JSX`
namespace. Install `@types/react` 19 alongside.

## TypeScript settings

The base is `strict`, `moduleResolution: "bundler"`, `jsx: "react-jsx"`, `allowJs` (a few files are `.js`/`.jsx`
with JSDoc types). On top of that the seams, every component and `src/theme` (minus the known failures below) and every public `.d.ts` also compile
cleanly with all of these on (see `tsconfig.vendoring.json` and `tsconfig.vendoring-dts.json`):

- `exactOptionalPropertyTypes`
- `noUncheckedIndexedAccess`
- `verbatimModuleSyntax` (type-only imports use `import type`)
- `isolatedModules`
- `noImplicitOverride`, `noImplicitReturns`, `noFallthroughCasesInSwitch`

Every copied component and theme file passes these flags: the `KNOWN_FAILING` allowlist (issue #99) is empty.
If your app turns these flags on and a file you copied fails, report it.

## Lint rules

This repository runs no ESLint and CI does not check any lint rule. Two React Compiler rules of
`eslint-plugin-react-hooks` (checked by hand with 7.1.1), `react-hooks/set-state-in-effect` and
`react-hooks/static-components`, have this state in the copied files:

- `StateLayer.jsx`, `forms/SelectionMark.tsx`, `useMotionValue.ts` and `buttons/useFabTravel.ts` pass both.
  `useFabTravel.ts` does so with one inline exemption, with its reason: it measures a second layout before paint.
- These still fail `set-state-in-effect`: `a11y.ts`, `components/useOverlayMotion.ts`, `collections/SnackbarHost`,
  `expressive/Calendar`, `expressive/DatePicker`, `expressive/LinearWavyProgress`, `expressive/TimePicker`,
  `forms/Autocomplete`, `forms/MaskedField`, `futurist/DataReadout`, `navigation/AppBarRow` and
  `navigation/CommandPalette`. Exempt the ones you copy.

The copied files carry `eslint-disable` comments for `react-hooks` rules, so register the plugin where you lint
them, in a release that defines `react-hooks/set-state-in-effect` (7.1.1 is the one checked here): ESLint reports a
directive for a rule it does not know as an error.

## Checking it

```bash
pnpm check:vendoring --list   # print the exact set a consumer copies besides src/components and src/theme
pnpm check:vendoring   # strict-flag type-check of the seams, the public .d.ts and a clean-project copy of src/theme and src/components (about 10 s CPU)
pnpm test              # includes the fast static half: seam files exist, peer ranges match this page, no direct react-native value imports
```

`check:vendoring` is a separate command because it roughly doubles the time of `pnpm test`. It also copies
the seams, `src/theme` and `src/components` into an empty temporary project with its own strict tsconfig and
checks it twice: as is, and with `allowImportingTsExtensions`. CI runs it as the `vendoring` job in
`.github/workflows/ci.yml` (pull requests only, read-only permissions, no secrets).

How the copy is built (`scripts/vendoring-clean.mjs`): the seams, `src/theme` and `src/components` are copied
without stories and tests, then every relative import of a copied file (read with TypeScript's own parser, so regex literals, template expressions and comments cannot confuse it) is followed, transitively, and what it
reaches is copied at the same relative path (`src/fontScale.js`, `src/isDev.js`, `tokens/_hct.js`, ...). A new
helper therefore needs no list entry. An import that does not resolve fails the check with a readable message.
Every copied `.ts` and `.tsx` file is type-checked.

Known failures: the `KNOWN_FAILING` allowlist in `scripts/vendoring-clean.mjs` is empty (issue #99 is done), so
every copied file, including every new component, must pass. The mechanism stays for a future exception: a file
that does not pass the strict flags, or imports one that does (tsc reports the error in the imported file wherever
it is pulled in), can be listed there, and an empty array is a valid state. The allowlist cleans itself: the check
fails with `stale allowlist entry, remove it` when an entry no longer fails.
