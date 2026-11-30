# Story tests

Every story runs as a test in headless Chromium through `@storybook/addon-vitest` (Vitest browser mode plus
Playwright). A story passes when it renders without throwing, its `play` function passes, and its accessibility
check (axe) passes at the level set by `parameters.a11y.test`.

## Run locally

```bash
pnpm install
pnpm exec playwright install chromium   # once; about 200 MB for the headless shell, cached in ~/.cache/ms-playwright
pnpm test-storybook                     # all stories, about 80 s on a laptop
pnpm test-storybook forms/Switch        # a subset: any substring of the story file path
```

`pnpm test` (calendar-core, `node:test`) is a separate, browser-free suite.

## Accessibility level

`a11y.test` is `todo` globally (`.storybook/preview.tsx`): violations show in the Storybook panel and do not fail
the run. A story or file that is clean sets `parameters: {a11y: {test: 'error'}}` and then fails on any violation.
Move more stories to `error` as their findings are fixed; never lower one to get green.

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
      - uses: actions/checkout@v6
      - uses: pnpm/action-setup@v6
      - uses: actions/setup-node@v6
        with: {node-version: 24, cache: pnpm}
      - run: pnpm install --frozen-lockfile
      - id: pw
        run: echo "v=$(pnpm exec playwright --version | awk '{print $2}')" >> "$GITHUB_OUTPUT"
      - uses: actions/cache@v5
        id: pwcache
        with:
          path: ~/.cache/ms-playwright
          key: playwright-${{ runner.os }}-${{ steps.pw.outputs.v }}
      - if: steps.pwcache.outputs.cache-hit != 'true'
        run: pnpm exec playwright install --with-deps chromium --only-shell
      - if: steps.pwcache.outputs.cache-hit == 'true'
        run: pnpm exec playwright install-deps chromium
      - run: pnpm test-storybook --shard=${{ matrix.shard }}/2
```

Pin the action versions to the ones `ci.yml` already uses. `--only-shell` skips the full Chromium build, which
headless runs do not need. A shard of 2 halves the wall clock (measured: 399 of 855 tests in 38 s versus about
80 s). The cache key contains the Playwright version, so a bump re-downloads once.

## Making it required

1. Merge the job as non-required and watch it for about two weeks of green runs on `main` and on pull requests.
2. If it stays green, drop `continue-on-error`.
3. A repository admin adds the new check names (`storybook-tests (1/2)`, `storybook-tests (2/2)`) to the `main`
   ruleset, see `docs/maintainers.md`. Branch protection is not changed by any automation.
