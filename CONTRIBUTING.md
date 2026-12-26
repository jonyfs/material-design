# Contributing

Thank you for helping. This repository is a Material Design 3 Expressive component library for
React Native with a Storybook. By taking part you agree to the [Code of Conduct](CODE_OF_CONDUCT.md).

## Language

**Every file in this repository is written in English**: code, comments, stories, docs, commit
messages and pull request text. The documentation shown on the GitHub Pages site is the one exception:
it may also be translated. English is the source of truth; translations live in
`docs/i18n/<locale>/`.

## Setup

```bash
pnpm install        # Node 24 or newer
pnpm storybook      # http://127.0.0.1:6006 (fixed port)
pnpm typecheck   # must stay at zero errors; CI rejects any new one
pnpm test
pnpm build-storybook
```

`pnpm typecheck` runs TypeScript 7 (the `typescript-7` alias of `typescript@7.0.2`, see
`scripts/typecheck.mjs`). The `typescript` package itself stays on 5.9.3 on purpose: TypeScript 7
ships no classic JavaScript compiler API (only an unstable new one), and Storybook's docgen (react-docgen-typescript), the vendoring
parser and the vendoring consumer check (`pnpm check:vendoring`, which proves consumers on 5.9) all
need it. Do not bump `typescript` to 7 until Storybook's docgen supports it (#199).

## Adding or changing a component

1. Branch from `main` (`feat/<name>` or `stories/<area>`).
2. Component code lives in `src/components/<category>/<Name>.tsx`. Import platform primitives from
   `src/rn`, `src/svg` and `src/blur`, never from `react-native` directly in a component.
3. Read colors, shape, type and motion from `useTheme()`. React Native has no cascade, so a component
   must not rely on inherited color.
4. Add `<Name>.stories.tsx` next to it with `argTypes` for enums and booleans,
   a Default story and one story per meaningful variant or state.
5. Meet the accessibility rules in the component's notes: labels on icon-only controls, 48dp touch
   targets, visible focus, and no meaning carried by hover alone.
6. Open a pull request. Keep it to one component family so it can be reviewed in one pass.

## Generated files

Do not hand-edit files derived from `tokens/themes.json` (the palette files under `src/theme` and
`tokens/themes.*`). Change the source and update the derived files. The old notes on this are kept in
[docs/legacy/CONTRIBUTING-from-artifact.md](docs/legacy/CONTRIBUTING-from-artifact.md).

## Review loop

Every pull request goes through three Agent Skills installed in `.claude/skills/`:

- `pr-reviewer` reads the diff and publishes a `PASSED` or `BLOCKED` verdict.
- `pr-fixer` fixes the findings, with a failing test first.
- `pr-fixer` also resolves conflicts with `main` (`pr-merge-fixer` is a retired stub since 0.31.0).

The skills never merge. A maintainer merges contributors' pull requests. An agent session started by a maintainer may merge a pull request it opened, or one the maintainer told it to merge, only under the conditions and exceptions in the Merging section of [CLAUDE.md](CLAUDE.md).

## Licensing of contributions

By submitting a contribution you agree to license it under the Apache License 2.0 (see
[LICENSE](LICENSE)). Do not copy code from a project with an incompatible license (for example GPL).
Keep third-party notices up to date in [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
