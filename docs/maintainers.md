# Maintainer notes

Recommended repository ruleset for `main`. These settings are not applied by any automation: the
repository owner decides and applies them in Settings > Rules > Rulesets.

- Target: the default branch (`main`).
- Require a pull request before merging, with at least one approval and stale approvals dismissed on new pushes.
- Require status checks to pass: the `check` job from the CI workflow (`.github/workflows/ci.yml`) and the review gate (`pr-reviewer` verdict `PASSED` at the head commit).
- Require branches to be up to date before merging.
- Require linear history (squash or rebase merges only).
- Block force pushes and branch deletion.
- Do not allow bypass, except for the owner in emergencies.
