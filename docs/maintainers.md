# Maintainer notes

Recommended repository ruleset for `main`. These settings are not applied by any automation: the
repository owner decides and applies them in Settings > Rules > Rulesets.

- Target: the default branch (`main`).
- Require a pull request before merging. No approval count: the `pr-reviewer` verdict is the review gate, and one account cannot approve its own pull request.
- Require status checks to pass: the `check` job from the CI workflow (`.github/workflows/ci.yml`) and the review gate (`pr-reviewer` verdict `PASSED` at the head commit).
- Require branches to be up to date before merging.
- Allow merge commits: the Merging section of `CLAUDE.md` uses them, so do not require linear history.
- Block force pushes and branch deletion.
- Do not allow bypass, except for the owner in emergencies.
- Story tests: once the proposed non-required `storybook-tests` job (see `docs/testing.md`) has been green for about two weeks, add its check names to the required status checks. This needs a repository admin; no automation does it.
