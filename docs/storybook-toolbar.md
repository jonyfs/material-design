# Storybook toolbar and tag badges

## Toolbar globals

Three globals sit next to Theme, Mode, Contrast and Variant. All of them change what is rendered, in the
canvas and in docs pages (`.storybook/preview.tsx`, `Environment`).

| Global | Values | Effect |
| --- | --- | --- |
| Direction | Left to right, Right to left | Sets `dir` and CSS `direction` on the story wrapper and on `<html>`. Rows flip, text aligns to the end edge. |
| Text scale | 1x, 1.5x, 2x | Feeds `TextScaleContext` (the minimum touch target grows to 48 x scale) and applies CSS `zoom` to the canvas. |
| Motion | Full motion, Reduced motion | Sets `globalThis.__mdReducedMotion` to true for Reduced motion and leaves it unset for Full motion (so the OS preference applies), which `useReducedMotion` reads (see `src/a11y.ts`). The wrapper remounts so components pick it up. |

Limits. react-native-web has no system font scale, so `useWindowDimensions().fontScale` stays 1 in the browser
and the real hook cannot be driven; `zoom` scales the whole canvas (text, spacing and icons together), which is
an approximation of large text. Directional styles written with physical `left` and `right` do not flip; only
logical layout (flex rows, text alignment) does. Reduced motion is the same switch as the operating system
setting, so a story can also be checked by turning that on. The global is read by React only: CSS in
server-rendered HTML cannot see it (see the reduced motion limits in `docs/i18n/en/accessibility.mdx`).

Use the globals in a story with `globals: {direction: 'rtl'}`, `globals: {textScale: '2'}` or
`globals: {motion: 'reduced'}`.

## Mode: Both

Mode has a third value, Both, which draws the story twice: a light and a dark column side by side, each with its own
`ThemeProvider`. Light is the default, so story tests render a story once. A story can ask for it with
`globals: {mode: 'both'}`.

In Both, everything in a story exists twice, so read it as a visual comparison:

- `findByRole` and `findByText` find two elements, so most `play` functions fail in the panel. Switch back to Light or
  Dark to run them.
- An overlay (dialog, sheet, menu) stays inside its column. Only one of the two copies can hold the keyboard focus, so
  check focus order and Escape in a single mode.
- Each column is half as wide, so layouts that depend on the space they get can change. The Accessibility panel may
  report duplicated landmarks that a single mode does not have.

## Tag badges

`storybook-addon-tag-badges` shows a badge in the sidebar and toolbar for these tags: `new`, `experimental`
(also `beta`, `alpha`), `deprecated`. The addon defaults (`outdated`, `danger`, `code-only`, `version:*`) still
work. Wording and colours are in `.storybook/manager.ts`. Add the tag to a component's `tags` in `meta`, or to a
single story; keep `autodocs` in the list. Example: `src/components/core/Badge.stories.tsx` (`new`).

## Coverage

```bash
pnpm test-storybook:coverage   # V8 coverage of src/ while every story runs; HTML report in coverage/
```

No threshold is set yet. Set a floor from the baseline in the pull request that introduced it, and never lower it
to get green.
