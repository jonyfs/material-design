# Accessibility gate

Every story is checked with axe, and a violation fails the story test (`pnpm test-storybook`, required in CI). The
stories that fail today are named in one list, `.storybook/a11y-gate.json`. That list may only get shorter.

## Mechanism

- `.storybook/a11y-gate.json` has two parts:
  - `pending`: story file, then story id, then the axe rules it fails. These stories stay on `todo`: the panel shows the
    violations and the run stays green.
  - `exceptions`: stories that switch off the check or a rule, or run a single rule, each for a reason written next to the story.
- `.storybook/a11y-gate.ts` reads the list in an `afterEach` of `.storybook/preview.tsx`, just before axe runs. A story
  that is not in `pending` runs at `error`, so **a new file or a new story is gated with no edit**, also in a file that
  still has pending stories.
- A story cannot relax itself. `test: 'todo'` on a gated story has no effect, and `test: 'off'`, `runOnly` or a disabled rule
  that is not in `exceptions` fails the story test. So does any other axe option (`disable`, `context`, `checks`, a rule's
  `selector` or `reviewOnFail`, ...) and a global that makes the addon skip axe (`a11y.manual`, `ghostStories`).
- `scripts/a11y-gate.test.mjs` runs in `pnpm test`, so in CI. It fails when an entry names a story that does not exist,
  when a story file has the `!test` tag, which would take its stories out of the run, and when either part has an entry, or a
  pending story a rule, that the base commit does not have. The base is the first parent of the checked-out
  commit in CI (fetched when the checkout is shallow) and the merge base with `origin/main` on a laptop. Moving the list
  to another path would skip that comparison, so review such a change by hand.
- Story ids come from the title, so the same test needs a literal `title` in every story file, used by that file only.

## Removing a pending entry

1. See everything a file still fails: `STORYBOOK_A11Y_ALL=1 pnpm test-storybook core/Avatar`. This gates the pending
   stories too.
2. Fix the violation in the component, or in the story when the story is wrong. Do not disable the rule.
3. Delete the story's line from `.storybook/a11y-gate.json`, and the file's block when it is empty.

The preview waits two frames before axe, so that state set from `onLayout` (a sheet body that becomes focusable when it
overflows) is in the page. An entry animation can still cause a `color-contrast` or `aria-hidden-focus` failure that is gone a moment later. Run the
story again before you call it a violation, and make the story wait for the animation to end.

A pending story cannot be renamed, because its new id is a new entry. Fix it in the same change.

## State on 2026-12-22

| Folder under `src` | Story files | Fully gated | Pending stories |
| --- | --- | --- | --- |
| `components/core` | 9 | 9 | 0 |
| `components/buttons` | 5 | 5 | 0 |
| `components/forms` | 23 | 23 | 0 |
| `components/navigation` | 17 | 17 | 0 |
| `components/collections` | 17 | 17 | 0 |
| `components/sheets` | 2 | 2 | 0 |
| `components/expressive` | 20 | 20 | 0 |
| `components/futurist` | 6 | 6 | 0 |
| `components/charts` | 18 | 18 | 0 |
| `components (root)` | 3 | 3 | 0 |
| `theme` | 6 | 6 | 0 |
| `apps` | 26 | 24 | 3 |
| `screens` | 2 | 2 | 0 |
| Total | 154 | 152 | 3 |

## Why the pending stories fail

| Cause | Rule | Stories |
| --- | --- | --- |
| Two navigation landmarks on a page, and at least one from a navigation component has no name | `landmark-unique` | 2 in `Homes`, 1 in `Ledgerline` |

Both apps draw the `AppShell` navigation and a second bar inside the screen. `NavigationBar`, `WideNavigationRail`,
`ShortNavigationBar` and `ExpressiveNavBar` take no accessible name, so naming the second bar needs a new prop.

A pending story stays green when it breaks a rule that its entry does not name. `STORYBOOK_A11Y_ALL=1` shows such a rule.

The eight exceptions are stories about a missing name.
