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
| `components/core` | 9 | 7 | 5 |
| `components/buttons` | 5 | 4 | 8 |
| `components/forms` | 23 | 20 | 8 |
| `components/navigation` | 17 | 17 | 0 |
| `components/collections` | 17 | 17 | 0 |
| `components/sheets` | 2 | 2 | 0 |
| `components/expressive` | 20 | 19 | 25 |
| `components/futurist` | 6 | 6 | 0 |
| `components/charts` | 18 | 18 | 0 |
| `components (root)` | 3 | 3 | 0 |
| `theme` | 6 | 6 | 0 |
| `apps` | 26 | 23 | 12 |
| `screens` | 2 | 1 | 1 |
| Total | 154 | 143 | 59 |

## Why the pending stories fail

| Cause | Rule | Stories |
| --- | --- | --- |
| `Calendar`: a month day that shows "+N more" is named with "N events", so the shown text is not in the name | `label-content-name-mismatch` | 25 in `Calendar` |
| `FileUpload`: the drop zone joins its label and limits with ". ", so the name is not the text it shows | `label-content-name-mismatch` | 6 in `FileUpload` |
| `AvatarGroup`: the children of the `list` are not list items | `aria-required-children` | 3 in `Avatar`, 4 in `Ledgerline` |
| `Card`: a static card with `accessibilityLabel` is a `div` with a label and no role | `aria-prohibited-attr` | 2 in `Card` |
| `Autocomplete`: the `listbox` stays when there are no matches | `aria-required-children` | 1 in `Autocomplete` |
| `ChipInput`: disabled text is at 38% and axe cannot tell it belongs to a disabled control | `color-contrast` | 1 in `ChipInput` |
| Two navigation landmarks on a page, and at least one from a navigation component has no name | `landmark-unique` | 2 in `Homes`, 1 in `Ledgerline` |
| `Ledgerline`: the adjust stock `BottomSheet` and its input have no name | `aria-dialog-name`, `aria-input-field-name` | 1 in `Ledgerline` |
| `Screens`: the hourly forecast scrolls sideways and cannot take focus | `scrollable-region-focusable` | 1 in `Screens` |
| Barber Suite: the visit rows are named with a sentence that does not contain the text they show | `label-content-name-mismatch` | 4 in `BarberSuite` |
| `Fab` stories: the label passed by the story is not the visible text | `label-content-name-mismatch` | 7 in `Fab` |
| `Fab` story that freezes the collapse with the label at half opacity | `color-contrast` | 1 in `Fab` |

A pending story stays green when it breaks a rule that its entry does not name. `STORYBOOK_A11Y_ALL=1` shows such a rule.

`SurfaceInsideAnItem` in `ButtonGroup` has `aria-dialog-name` switched off, because one of the four surfaces it opens is a
dialog without a name. It is an exception, not a passing story. The other eight exceptions are stories about a missing name.
