# Maintainer notes

Recommended repository ruleset for `main`. These settings are not applied by any automation: the
repository owner decides and applies them in Settings > Rules > Rulesets.

- Target: the default branch (`main`).
- Require a pull request before merging. No approval count while there is one maintainer: an account cannot approve its own pull request. With a second maintainer, require one approval and dismiss stale approvals.
- Require status checks to pass: `check`, `storybook-tests (1/2)` and `storybook-tests (2/2)` from the CI workflow (`.github/workflows/ci.yml`). The `pr-reviewer` verdict is not enforced by GitHub until a `review-gate` workflow is installed (template in `.claude/skills/pr-reviewer/templates/review-gate.yml`); add its check here then.
- Require branches to be up to date before merging.
- Allow merge commits: the Merging section of `CLAUDE.md` uses them, so do not require linear history.
- Block force pushes and branch deletion.
- Do not allow bypass, except for the owner in emergencies.
