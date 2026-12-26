# Project guide for AI agents

React Native Material 3 Expressive library with a Storybook published to GitHub Pages.
All files are written in English (the GitHub Pages docs also ship in pt-BR and es under `docs/i18n/`).

## Commands

```bash
pnpm install           # run first: every command below needs node_modules
pnpm storybook         # dev server on http://127.0.0.1:6006 (fixed port, --exact-port), MCP at /mcp
pnpm build-storybook   # static build; CI runs this on every pull request
pnpm test              # scripts/run-tests.mjs: node:test over src/**/*.test.js and scripts/**/*.test.mjs, minus the Vitest suite Calendar.test.js and two timing-sensitive calendar-core cases (--test-skip-pattern)
pnpm test-storybook    # every story as a browser test (Vitest + Playwright); run `pnpm exec playwright install chromium` once first, see docs/testing.md
pnpm check:vendoring  # strict type-check of every component, src/theme and seam file a consumer copies, in a clean project; the KNOWN_FAILING allowlist is empty by default; see [README](README.md) "Vendoring" and [docs/vendoring.md](docs/vendoring.md); slower than pnpm test, run it when you touch any file listed by `pnpm check:vendoring --list` or a seam or helper named in docs/vendoring.md
pnpm typecheck         # scripts/typecheck.mjs: tsc --noEmit on TypeScript 7 (the `typescript-7` alias); `typescript` stays 5.9 for docgen and vendoring; required in CI and must stay at 0 errors
```

Never enable `autoPort` or drop `--exact-port`: `.mcp.json` points at port 6006, so a silent port change breaks the MCP link. If 6006 is busy, free it. Run Storybook CLI tools with `pnpm exec storybook ...` (after `pnpm install`), not a global install.

## Skills to use in this repo (use them without being asked)

| When | Skill |
| --- | --- |
| Before creating, editing or deleting a component, story, style or token | `stories` (official Storybook skill, pinned to 10.6; it runs `pnpm exec storybook skills stories` and follows that workflow). Two overrides: keep `--exact-port` on 6006 (never `autoPort: true`), and use `pnpm exec`, not `npx` |
| Looking up a component's props or usage | `pnpm exec storybook tools docs list` then `docs show` (needs the dev server and the MCP addon) |
| Building or changing UI | `agent-skills:frontend-ui-engineering` |
| Changing logic (calendar core, theme resolution, contrast) or fixing a bug | `agent-skills:test-driven-development`: write the failing test first |
| Verifying a story really renders (console errors, accessibility, layout) | `agent-skills:browser-testing-with-devtools`, against the running Storybook |
| Setting or protecting the quality bar (typecheck, contrast, coverage) | `agent-skills:constraint-driven-development`; never weaken a check to get green |
| Checking tokens, color roles, shape, motion or a11y against the spec | `anthropic-skills:material-3` |
| Visual polish and spacing review | `design-review` |
| Dependencies, licenses, secrets, workflows | `agent-skills:security-and-hardening` |
| Any pull request | `pr-reviewer`, then `pr-fixer`; conflicts go to `pr-merge-fixer`. These skills never merge; see Merging below |

## Merging

A session merges the pull request it is driving, without asking, when all of these hold:

- `pr-reviewer` gave `review:passed` on the current head commit (never add the label by hand);
- the required checks are green, there is no conflict and no open change request.

Use `gh pr merge` with a merge commit, never with `--admin`. A person merges pull requests from forks, pull requests labelled `needs-owner-merge`, and pull requests that another session or person is driving.

## Rules that came out of reviews

- Import platform primitives from `src/rn`, `src/svg` and `src/blur`, never from `react-native` directly in a component.
- Every story file has a Default story and argTypes for enums and booleans. The `autodocs` tag is set once in `.storybook/preview.tsx`; do not repeat it per file (opt out with `tags: ['!autodocs']`).
- A control that changes nothing is a bug: if a story keeps its own state, resync it from args or drop the control.
- Text inside a story must take its color from `useTheme()`, or it is unreadable in dark mode.
- Do not put non-English text in stories or sample data.
- Components are copied by consumers: keep seam imports extensionless and import platform values only from the seams ([README](README.md) "Vendoring", [docs/vendoring.md](docs/vendoring.md)).
- Never commit Google Sans. Roboto is the fallback.
