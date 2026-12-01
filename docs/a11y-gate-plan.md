# Accessibility gate plan

Status: `parameters.a11y.test` is `todo` globally in `.storybook/preview.tsx`, so axe violations show in the panel but never fail CI. The project notes record 132 known failures, so flipping the global default to `error` would turn the run red. This plan raises the gate one folder at a time with a tracked allowlist, and never lowers a story to get green.

## Mechanism

1. Keep the global default at `todo`.
2. A folder is "gated" when every story file in it sets `parameters: {a11y: {test: 'error'}}` in its meta, except the files on that folder's allowlist below.
3. Each allowlisted file keeps `test: 'todo'` with a comment naming the axe rule it fails, so the debt is visible in the diff.
4. When the last allowlisted file in a folder is fixed, delete its row. When every folder is gated, flip the global default to `error` and delete the per-file parameters.
5. A script that lists story files per folder without `test: 'error'` (the allowlist) can be added to `scripts/check-stories.mjs` once the first folder is gated. It is not part of this change.

## Order and starting point

Run `pnpm test-storybook` with the default flipped locally (never committed) and record the failing story ids per folder in the table. Fix in this order, smallest and most reused first:

| Order | Folder | Story files | Already `error` | Notes |
| --- | --- | --- | --- | --- |
| 1 | `core` | 9 | none | Base primitives, every other folder depends on them. |
| 2 | `buttons` | 4 | none | Name and touch target rules. |
| 3 | `forms` | 23 | PasswordField, TextField, Select | Label and name rules dominate. |
| 4 | `navigation` | 17 | none | Landmarks, tab/tablist roles, contrast of selected states. |
| 5 | `collections` | 17 | Banner | List roles, progress names. |
| 6 | `sheets` | 2 | none | Dialog focus and names. |
| 7 | `expressive` | 20 | none | Several components are being reworked elsewhere, schedule after them. |
| 8 | `futurist` | 6 | none | Decorative contrast: expect real colour fixes. |
| 9 | `charts` | 18 | none | Needs a text alternative per chart. |
| 10 | `apps`, `screens`, `theme` | rest | Neobank | Gate last: they compose everything above. |

## Per-folder checklist

1. Flip the folder locally, run its stories, list failures by rule.
2. Fix real violations in the component, not in the story.
3. For a false positive, disable that single rule on that story with a written reason; do not set `test: 'off'`.
4. Add `parameters: {a11y: {test: 'error'}}` to each clean file and commit one folder per pull request.
5. Record any file left on `todo` in this document with its failing rule and an owner.

## Allowlist (files still on `todo`)

Filled in as each folder is gated. Empty until the first folder lands.

| File | Failing rule | Owner |
| --- | --- | --- |
