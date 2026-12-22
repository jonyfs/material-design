# Story tests

Every story runs as a test in headless Chromium through `@storybook/addon-vitest` (Vitest browser mode plus
Playwright). A story passes when it renders without throwing, its `play` function passes, and its accessibility
check (axe) finds no violation, unless `.storybook/a11y-gate.json` names the story.

## Run locally

```bash
pnpm install
pnpm exec playwright install chromium   # once; about 200 MB for the headless shell, cached in ~/.cache/ms-playwright
pnpm test-storybook                     # all stories, about 50 s on a laptop
pnpm test-storybook forms/Switch        # a subset: any substring of the story file path
```

`pnpm test` (calendar-core, `node:test`) is a separate, browser-free suite.

## Accessibility level

Every story runs at `error`, so any axe violation fails it. The only stories on `todo` are the ones named in
`.storybook/a11y-gate.json`; their violations show in the Storybook panel. A new story is gated without any parameter,
and a story cannot lower its own level. The list may only get shorter: `scripts/a11y-gate.test.mjs`, part of
`pnpm test`, compares it with the base commit. See `docs/a11y-gate-plan.md` for the rules and the open violations.

The preview waits for the Material Symbols font before each story (`loaders`). axe only recognises an icon ligature
such as `visibility` once the font is loaded; without the wait it reports a false `label-content-name-mismatch`
that comes and goes between runs.

## Writing a play test

Use `storybook/test` (`expect`, `userEvent`, `within`) and `step` to name phases. Query by role and accessible
name, not by class. Press keys with `userEvent.keyboard('{ArrowRight}')`; react-native-web `Pressable` responds to
real pointer and keyboard events. Check that a new assertion can fail: change the expected value once and watch
the story go red.

## CI

The `storybook-tests` job in `.github/workflows/ci.yml` runs the whole suite in two shards on every pull request, and
both shards are required on `main` (#229), so a failing story test or an accessibility violation blocks the merge.
CI files are changed by a person.
