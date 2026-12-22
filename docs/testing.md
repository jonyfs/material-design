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

## Proposed CI job (not enabled)

CI files are changed by a person. Proposal for `.github/workflows/ci.yml`, next to the existing `check` job, which
keeps its name. The job is not required at first (`continue-on-error`), so a flaky run cannot block merges.

```yaml
  storybook-tests:
    name: storybook-tests (${{ matrix.shard }}/2)
    runs-on: ubuntu-latest
    timeout-minutes: 15
    continue-on-error: true
    strategy:
      fail-fast: false
      matrix:
        shard: [1, 2]
    steps:
      - uses: actions/checkout@v7
      - uses: pnpm/action-setup@v6
      - uses: actions/setup-node@v7
        with:
          node-version: 24
          cache: pnpm
      - run: pnpm install --frozen-lockfile
      - name: Install the Chromium headless shell
        run: pnpm exec playwright install --with-deps chromium --only-shell
      - run: pnpm test-storybook --shard=${{ matrix.shard }}/2
```

The action pins above are copied from `ci.yml`. `--only-shell` skips the full Chromium build, which
headless runs do not need. Two shards run in parallel on two runners, so each handles about half the stories (measured locally: one shard of
about 400 stories took about 40 s, the whole suite about 50 s; browser start-up is a fixed cost, and CI runners differ).

The browser download is not cached here, because `ci.yml` uses no `actions/cache` step today. Adding one (key it on the
Playwright version, path `~/.cache/ms-playwright`) is a decision for a person, and the action must be pinned the same
way as the others.

## Making it required

1. Merge the job as non-required and watch it for about two weeks of green runs on `main` and on pull requests.
2. If it stays green, drop `continue-on-error`.
3. A repository admin adds the new check names (`storybook-tests (1/2)`, `storybook-tests (2/2)`) to the `main`
   ruleset, see `docs/maintainers.md`. Branch protection is not changed by any automation.
