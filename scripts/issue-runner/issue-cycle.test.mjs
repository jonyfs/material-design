import test from 'node:test';
import assert from 'node:assert/strict';
import {
  LABELS, readBlock, writeBlock, electLock, lockBody, cursorState, cursorBody, mergedSince, pushTime, fingerprintHash, sarifExit, harvestable,
  issueBody, dedupe, takeWithinCap, pickCandidates, orphans, mergeReport, envCheck,
  loopPrs, depthOneRefs, validRunId, clampCap, afterCursor,
} from './issue-cycle.mjs';

const H = 3600_000;
const NOW = Date.parse('2026-12-18T12:00:00Z');

// ---- runner-state blocks ---------------------------------------------------------------------

test('readBlock returns the fields of one fenced block, or null when it is missing', () => {
  const body = 'intro\n```runner-state\nlock: r1 2026-12-18T10:00:00Z\n```\ntail';
  assert.deepEqual(readBlock(body, 'runner-state'), {lock: 'r1 2026-12-18T10:00:00Z'});
  assert.equal(readBlock(body, 'runner-cursor'), null);
});

test('writeBlock replaces only its own block and keeps the rest of the body', () => {
  const body = 'intro\n```runner-state\nlock: old\n```\n```runner-cursor\nharvest_cursor: 2026-12-01T00:00:00Z\n```\ntail';
  const out = writeBlock(body, 'runner-state', {lock: 'r2 2026-12-18T12:00:00Z'});
  assert.deepEqual(readBlock(out, 'runner-state'), {lock: 'r2 2026-12-18T12:00:00Z'});
  assert.deepEqual(readBlock(out, 'runner-cursor'), {harvest_cursor: '2026-12-01T00:00:00Z'});
  assert.match(out, /^intro\n/);
  assert.match(out, /tail$/);
});

test('writeBlock appends a block that is not there yet', () => {
  const out = writeBlock('intro', 'runner-cursor', {harvest_cursor: 'x'});
  assert.deepEqual(readBlock(out, 'runner-cursor'), {harvest_cursor: 'x'});
});

// ---- lock (one comment per run on the Runner log; the oldest live one wins) --------------------

const c = (id, body, over = {}) => ({
  id, body, author: over.author ?? 'jonyfs', editor: over.editor ?? null, updatedAt: over.updatedAt ?? new Date(NOW - 60_000).toISOString(),
});

test('electLock: the oldest live lock comment by the owner wins, decided by comment id', () => {
  const comments = [c(10, lockBody('run-202612181100')), c(12, lockBody('run-202612181159'))];
  assert.deepEqual(electLock(comments, 'jonyfs', NOW), {winnerId: 10, winnerRun: 'run-202612181100', stale: []});
});

test('electLock: two sessions with the same run id do not both win', () => {
  // Same minute, same run id: only the older comment's session holds the lock.
  const comments = [c(10, lockBody('run-202612181200')), c(11, lockBody('run-202612181200'))];
  assert.equal(electLock(comments, 'jonyfs', NOW).winnerId, 10);
});

test('electLock ignores foreign and malformed lock comments and lists stale ones', () => {
  const comments = [
    c(5, lockBody('run-202612180800'), {updatedAt: new Date(NOW - 4 * H).toISOString()}),
    c(6, lockBody('run-202612180900'), {author: 'attacker'}),
    c(7, 'lock: run-202612180900'),
    c(8, '🤖 issue-runner\nlock: run 1'),
    c(9, lockBody('run-202612181200')),
  ];
  assert.deepEqual(electLock(comments, 'jonyfs', NOW), {winnerId: 9, winnerRun: 'run-202612181200', stale: [5]});
});

test('electLock ignores a lock comment someone else edited', () => {
  const comments = [c(10, lockBody('run-202612181100'), {editor: 'someone'}), c(11, lockBody('run-202612181200'))];
  assert.equal(electLock(comments, 'jonyfs', NOW).winnerId, 11);
});

test('electLock with no live lock elects nobody', () => {
  assert.deepEqual(electLock([], 'jonyfs', NOW), {winnerId: null, winnerRun: null, stale: []});
});

test('cursorState reads the owner\'s cursor comment and ignores forged ones', () => {
  const comments = [
    c(3, cursorBody('2026-12-01T00:00:00Z', 0), {author: 'attacker'}),
    c(4, cursorBody('2026-12-10T00:00:00Z', 250)),
    c(9, cursorBody('2027-01-01T00:00:00Z', 999)), // a second one: the oldest owner comment wins
  ];
  assert.deepEqual(cursorState(comments, 'jonyfs'), {id: 4, cursor: '2026-12-10T00:00:00Z', lastPr: 250});
  assert.equal(cursorState([], 'jonyfs'), null);
});

test('cursorState refuses a cursor comment someone else edited', () => {
  assert.throws(() => cursorState([c(4, cursorBody('2026-12-10T00:00:00Z', 1), {editor: 'someone'})], 'jonyfs'), /edited by someone/);
  assert.equal(cursorState([c(4, cursorBody('2026-12-10T00:00:00Z', 1), {editor: 'jonyfs'})], 'jonyfs').lastPr, 1);
});

test('cursorState refuses a cursor it cannot read instead of stalling harvest', () => {
  assert.throws(() => cursorState([c(4, cursorBody('x', 0))], 'jonyfs'), /cursor/);
  assert.throws(() => cursorState([c(4, cursorBody('2026-12-10T00:00:00Z', 'abc'))], 'jonyfs'), /cursor/);
});

// ---- harvest ---------------------------------------------------------------------------------

const result = (over = {}) => ({
  message: {text: over.claim ?? 'Label is read twice'},
  locations: [{physicalLocation: {artifactLocation: {uri: over.file ?? 'src/a.tsx'}}}],
  partialFingerprints: {'prReviewerFinding/v1': (over.hash ?? 'a'.repeat(64)) + ':1'},
  properties: {
    severity: over.severity ?? 'WARNING', status: over.status ?? 'open',
    dimension: 'a11y', finding_id: over.id ?? 'F1',
    ...(over.fix === undefined ? {suggested_fix: 'Drop the label'} : over.fix === null ? {} : {suggested_fix: over.fix}),
  },
});
const sarif = (...results) => ({runs: [{results}]});

test('fingerprintHash drops the report-order occurrence suffix', () => {
  assert.equal(fingerprintHash('b'.repeat(64) + ':2'), 'b'.repeat(64));
  assert.equal(fingerprintHash('b'.repeat(64)), 'b'.repeat(64));
});

test('sarifExit skips only the refusals that mean "nothing trusted to export"', () => {
  assert.equal(sarifExit(0, ''), 'ok');
  assert.equal(sarifExit(1, 'review-cycle: REFUSED. no trusted marker remains on #24, so there is no verdict to export'), 'skip');
  assert.equal(sarifExit(1, 'review-cycle: REFUSED. the head of #24 is abc but the last trusted marker names def'), 'skip');
  assert.equal(sarifExit(1, 'review-cycle: REFUSED. a comment by x was deleted by y at z'), 'skip');
  // A missing REVIEW_MARKER_AUTHORS, a crash, or any other exit 1 must not advance the cursor.
  assert.equal(sarifExit(1, 'review-cycle: REFUSED. REVIEW_MARKER_AUTHORS is not set or lists no login'), 'stop');
  assert.equal(sarifExit(1, 'Traceback (most recent call last):'), 'stop');
  assert.equal(sarifExit(2, ''), 'stop');
  assert.equal(sarifExit(null, ''), 'stop');
});

test('afterCursor keeps PRs after the cursor, ordered, and handles ties on the same second', () => {
  const prs = [
    {number: 5, mergedAt: '2026-12-18T10:00:00Z'},
    {number: 3, mergedAt: '2026-12-18T09:00:00Z'},
    {number: 4, mergedAt: '2026-12-18T10:00:00Z'},
    {number: 2, mergedAt: '2026-12-18T08:00:00Z'},
  ];
  assert.deepEqual(afterCursor(prs, '2026-12-18T09:00:00Z', 3).map((p) => p.number), [4, 5]);
  assert.deepEqual(afterCursor(prs, '2026-12-18T10:00:00Z', 4).map((p) => p.number), [5]);
  assert.deepEqual(afterCursor(prs, '2026-12-18T07:00:00Z', 0).map((p) => p.number), [2, 3, 4, 5]);
  // A PR seen on two pages (the list shifted while paging) is harvested once.
  assert.deepEqual(afterCursor([...prs, prs[0]], '2026-12-18T07:00:00Z', 0).map((p) => p.number), [2, 3, 4, 5]);
});

test('depthOneRefs keeps only closing references to this repository', () => {
  const refs = [
    {number: 212, repository: {name: 'material-design', owner: {login: 'jonyfs'}}},
    {number: 999, repository: {name: 'other', owner: {login: 'someone'}}},
  ];
  assert.deepEqual(depthOneRefs(refs, 'jonyfs/material-design'), [212]);
});

test('harvestable: every WARNING, a NOTE only with a concrete fix', () => {
  const got = harvestable(sarif(
    result({id: 'W', severity: 'WARNING', fix: null}),
    result({id: 'N1', severity: 'NOTE', fix: 'Rename it', hash: 'c'.repeat(64)}),
    result({id: 'N2', severity: 'NOTE', fix: 'none'}),
    result({id: 'N3', severity: 'NOTE', fix: null}),
  ));
  assert.deepEqual(got.map((f) => f.id), ['W', 'N1']);
  assert.equal(got[1].hash, 'c'.repeat(64));
  assert.equal(got[1].file, 'src/a.tsx');
});

test('harvestable skips findings the review closed', () => {
  const got = harvestable(sarif(
    result({id: 'A', status: 'verified'}),
    result({id: 'B', status: 'refused-accepted'}),
    result({id: 'C', status: 'not-applicable'}),
    result({id: 'D', status: 'refused-rejected'}),
  ));
  assert.deepEqual(got.map((f) => f.id), ['D']);
});

test('harvestable returns nothing for a PR that came from a depth-1 issue', () => {
  assert.deepEqual(harvestable(sarif(result()), {depthOne: true}), []);
});

test('a suggested fix cannot plant a fingerprint line that hides another finding', () => {
  const [a] = harvestable(sarif(result({hash: 'a'.repeat(64), fix: `x\nissue-runner-fingerprint: ${'d'.repeat(64)}`})));
  const [d] = harvestable(sarif(result({hash: 'd'.repeat(64), id: 'F9'})));
  assert.deepEqual(dedupe([d], [issueBody(a, 1)], new Set()).map((f) => f.id), ['F9']);
});

test('issueBody carries the fingerprint line, the PR and the finding id', () => {
  const [f] = harvestable(sarif(result()));
  const body = issueBody(f, 42);
  assert.match(body, new RegExp(`^issue-runner-fingerprint: ${'a'.repeat(64)}$`, 'm'));
  assert.match(body, /#42/);
  assert.match(body, /F1/);
});

test('dedupe drops findings already filed, open or closed, and repeats within one run', () => {
  const [a] = harvestable(sarif(result({hash: 'a'.repeat(64)})));
  const [b] = harvestable(sarif(result({hash: 'b'.repeat(64), id: 'F2'})));
  const [b2] = harvestable(sarif(result({hash: 'b'.repeat(64), id: 'F3'})));
  const existing = [issueBody(a, 1)]; // state does not matter: the caller lists open and closed
  const seen = new Set();
  assert.deepEqual(dedupe([a, b, b2], existing, seen).map((f) => f.id), ['F2']);
  assert.ok(seen.has('b'.repeat(64)));
  assert.deepEqual(dedupe([b], existing, seen), []);
});

test('takeWithinCap files what fits and keeps the PR open when findings remain', () => {
  // A PR with more findings than the cap must still make progress: dedupe skips the filed ones next run.
  assert.deepEqual(takeWithinCap([1, 2, 3, 4, 5, 6, 7], 0, 5), {take: [1, 2, 3, 4, 5], complete: false});
  assert.deepEqual(takeWithinCap([1, 2], 4, 5), {take: [1], complete: false});
  assert.deepEqual(takeWithinCap([1, 2], 3, 5), {take: [1, 2], complete: true});
  assert.deepEqual(takeWithinCap([], 5, 5), {take: [], complete: true});
});

test('mergedSince keeps merged PRs at or after the cursor and says when paging can stop', () => {
  const page = [
    {number: 9, merged_at: '2026-12-18T10:00:00Z', updated_at: '2026-12-18T11:00:00Z'},
    {number: 8, merged_at: null, updated_at: '2026-12-18T10:30:00Z'},
    {number: 7, merged_at: '2026-12-17T10:00:00Z', updated_at: '2026-12-18T10:10:00Z'}, // old merge, edited later
    {number: 6, merged_at: '2026-12-18T09:00:00Z', updated_at: '2026-12-18T09:00:02Z'},
    {number: 5, merged_at: '2026-12-18T07:00:00Z', updated_at: '2026-12-18T07:00:01Z'},
  ];
  const r = mergedSince(page, '2026-12-18T08:00:00Z');
  assert.deepEqual(r.prs.map((p) => p.number), [9, 6]);
  assert.equal(r.done, true);
  assert.equal(mergedSince(page.slice(0, 4), '2026-12-18T08:00:00Z').done, false);
  assert.deepEqual(r.prs[0], {number: 9, mergedAt: '2026-12-18T10:00:00Z'});
});

// ---- candidates ------------------------------------------------------------------------------

const issue = (number, over = {}) => ({
  number, body: over.body ?? 'text', author: {login: over.login ?? 'jonyfs'},
  labels: (over.labels ?? []).map((name) => ({name})),
});

test('pickCandidates applies the author rule', () => {
  const got = pickCandidates([
    issue(1),
    issue(2, {login: 'someone'}),
    issue(3, {login: 'someone', labels: ['runner:ok']}),
    issue(4, {body: '🤖 issue-runner\nlog'}),
    issue(5, {body: '🤖 issue-runner\nfiled', labels: ['from-review']}),
    issue(6, {body: '🤖 issue-runner\nsplit', labels: ['from-triage']}),
  ], {login: 'jonyfs'});
  assert.deepEqual(got.map((i) => i.number), [5, 1, 3, 6]);
});

test('pickCandidates admits from-review and from-triage only on issues the loop itself filed', () => {
  const got = pickCandidates([
    issue(7, {login: 'someone', labels: ['from-triage']}),
    issue(8, {login: 'someone', labels: ['from-review']}),
    issue(9, {body: 'plain', labels: ['from-review']}),
  ], {login: 'jonyfs'});
  // 9 is by the owner without the mark: admitted as an owner issue, not as a loop issue.
  assert.deepEqual(got.map((i) => i.number), [9]);
});

// The body pr-fixer's close-feedback.py writes: marker, banner, the fixer's text, the source.
const PR_FIXER_MARKER = '<!-- pr-fixer-issue: pr=517 source=comment:0123456789abcdef -->';
const PR_FIXER_BANNER = '🔧 **Written by pr-fixer** · found on #517';
const prFixerBody = `${PR_FIXER_MARKER}\n${PR_FIXER_BANNER}\n\nThe label wraps.\n\n**Source:** https://github.com/o/r/pull/517#discussion_r1\n`;

test('pickCandidates keeps issues filed by pr-fixer out until the maintainer adds runner:ok', () => {
  const bodies = [
    prFixerBody,
    prFixerBody.replace(/\n/g, '\r\n'),
    `Note added later.\r\n\r\n${prFixerBody}`,
    `\uFEFF  ${prFixerBody}`,
    `${PR_FIXER_MARKER}\nrewritten by hand`, // banner removed
    `${PR_FIXER_BANNER}\n\nrewritten by hand`, // marker removed
    `🤖 issue-runner\n${prFixerBody}`,
  ];
  const issues = bodies.map((body, i) => issue(i + 1, {body}));
  issues.push(issue(20, {body: prFixerBody, labels: ['bug', 'from-review']}));
  issues.push(issue(21, {body: `🤖 issue-runner\n${prFixerBody}`, labels: ['from-triage']}));
  assert.deepEqual(pickCandidates(issues, {login: 'jonyfs'}), []);

  const approved = issues.map((i) => ({...i, labels: [...i.labels, {name: 'runner:ok'}]}));
  assert.deepEqual(pickCandidates(approved, {login: 'jonyfs'}).map((i) => i.number).sort((a, b) => a - b),
    issues.map((i) => i.number).sort((a, b) => a - b));
  const parked = [issue(30, {body: prFixerBody, labels: ['runner:ok', 'needs-owner']})];
  assert.deepEqual(pickCandidates(parked, {login: 'jonyfs'}), []);
});

test('pickCandidates still admits owner issues that only mention the pr-fixer marker or banner', () => {
  const got = pickCandidates([
    issue(1, {body: 'The runner should skip `<!-- pr-fixer-issue:` bodies.'}),
    issue(2, {body: `Seen in #9: ${PR_FIXER_MARKER}`}),
    issue(3, {body: `> ${PR_FIXER_MARKER}\n> ${PR_FIXER_BANNER}`}),
    issue(4, {body: `- \`${PR_FIXER_BANNER}\` is the banner`}),
    {...issue(5), body: null},
    issue(6, {body: 'Comments 🔧 **Written by pr-fixer** are posted on the pull request.'}),
  ], {login: 'jonyfs'});
  assert.deepEqual(got.map((i) => i.number), [1, 2, 3, 4, 5, 6]);
});

// Anyone can open an issue and the check runs before the author rule, so it must stay linear.
test('pickCandidates reads a body of blank lines in linear time', () => {
  const body = `${'\n'.repeat(65_535)}x`;
  const start = performance.now();
  pickCandidates([issue(1, {login: 'someone', body})], {login: 'jonyfs'});
  const ms = performance.now() - start;
  assert.ok(ms < 1000, `took ${Math.round(ms)} ms`);
});

test('loopPrs: only same-repository auto/ branches opened by the owner', () => {
  const prs = [
    {number: 1, headRefName: 'auto/1-x', isCrossRepository: false, author: {login: 'jonyfs'}},
    {number: 2, headRefName: 'auto/2-x', isCrossRepository: true, author: {login: 'attacker'}},
    {number: 3, headRefName: 'auto/3-x', isCrossRepository: false, author: {login: 'someone'}},
    {number: 4, headRefName: 'feature/x', isCrossRepository: false, author: {login: 'jonyfs'}},
    {number: 5, headRefName: 'auto/5-x', isCrossRepository: true, author: {login: 'jonyfs'}},
  ];
  assert.deepEqual(loopPrs(prs, 'jonyfs').map((p) => p.number), [1]);
});

test('pickCandidates excludes parked labels, the Runner log and issues with an open auto PR', () => {
  const parked = ['needs-decision', 'needs-owner', 'needs-local', 'needs-owner-merge', 'tracking', 'wontfix'];
  const issues = [issue(10), issue(11), issue(12), ...parked.map((l, i) => issue(20 + i, {labels: [l]}))];
  const got = pickCandidates(issues, {login: 'jonyfs', runnerLog: 11, linked: new Set([12])});
  assert.deepEqual(got.map((i) => i.number), [10]);
});

test('pickCandidates puts an unfinished triage split first, then from-review, then by number', () => {
  const got = pickCandidates([
    issue(3),
    issue(9, {body: 'x\n```runner-split\nabc: pending\n```'}),
    issue(8, {body: 'x\n```runner-split\nabc: child #12\n```'}),
    issue(7, {labels: ['from-review']}),
  ], {login: 'jonyfs'});
  assert.deepEqual(got.map((i) => i.number), [9, 7, 3, 8]);
});

// ---- orphans ---------------------------------------------------------------------------------

test('orphans: an auto branch with no PR last pushed over 3 h ago is deleted, others are kept', () => {
  const branches = [
    {name: 'auto/1-old', pushedAt: new Date(NOW - 4 * H).toISOString()},
    {name: 'auto/2-young', pushedAt: new Date(NOW - 1 * H).toISOString()},
    {name: 'auto/3-with-pr', pushedAt: new Date(NOW - 9 * H).toISOString()},
    {name: 'feature/x', pushedAt: new Date(NOW - 9 * H).toISOString()},
    {name: 'auto/4-unknown', pushedAt: null}, // no push time known: never deleted
  ];
  assert.deepEqual(orphans(branches, [{headRefName: 'auto/3-with-pr'}], NOW), ['auto/1-old']);
});

test('pushTime: the newest branch event of any kind, none after a deletion', () => {
  const ev = (activity_type, timestamp) => ({activity_type, timestamp});
  assert.equal(pushTime([ev('branch_creation', '2026-12-18T11:00:00Z')]), '2026-12-18T11:00:00Z');
  assert.equal(pushTime([ev('force_push', '2026-12-18T11:30:00Z'), ev('push', '2026-12-18T05:00:00Z')]), '2026-12-18T11:30:00Z');
  // Recreated after a deletion: the old incarnation's pushes never count.
  assert.equal(pushTime([ev('branch_creation', '2026-12-18T11:50:00Z'), ev('branch_deletion', '2026-12-18T06:00:00Z'),
    ev('push', '2026-12-18T05:00:00Z')]), '2026-12-18T11:50:00Z');
  assert.equal(pushTime([ev('branch_deletion', '2026-12-18T06:00:00Z')]), null);
  assert.equal(pushTime([]), null);
});

// ---- merge-ok (report only in v1) ------------------------------------------------------------

const patch = (file, lines) => `diff --git a/${file} b/${file}\n--- a/${file}\n+++ b/${file}\n@@ -1,1 +1,1 @@\n${lines.join('\n')}\n`;

test('mergeReport: a logic-only change would qualify', () => {
  const r = mergeReport(patch('src/components/core/Button.tsx', ['-  const a = 1;', '+  const a = 2;']));
  assert.deepEqual(r, {wouldQualify: true, reasons: []});
});

test('mergeReport names every reason a change would not qualify', () => {
  const cases = [
    ['.github/workflows/ci.yml', ['+x'], /owner-only/],
    ['CLAUDE.md', ['+x'], /owner-only/],
    ['.claude/skills/pr-fixer/SKILL.md', ['+x'], /owner-only/],
    ['package.json', ['+x'], /dependency/],
    ['pnpm-lock.yaml', ['+x'], /dependency/],
    ['docs/components/core/Button.d.ts', ['+x'], /public types/],
    ['src/theme/tokens.ts', ['+export type Tone = string;'], /exported type/],
    ['src/components/core/Button.tsx', ['+    backgroundColor: colors.primary,'], /style/],
  ];
  for (const [file, lines, why] of cases) {
    const r = mergeReport(patch(file, lines));
    assert.equal(r.wouldQualify, false, file);
    assert.match(r.reasons.join('; '), why, file);
  }
});

test('mergeReport sees renames, binaries, quoted paths and the file list, and ignores headers inside hunks', () => {
  const rename = 'diff --git a/docs/x.yml b/.github/workflows/x.yml\nsimilarity index 100%\nrename from docs/x.yml\nrename to .github/workflows/x.yml\n';
  assert.match(mergeReport(rename).reasons.join(), /owner-only/);
  const binary = 'diff --git a/.claude/skills/a/x.png b/.claude/skills/a/x.png\nnew file mode 100644\nBinary files /dev/null and b/.claude/skills/a/x.png differ\n';
  assert.match(mergeReport(binary).reasons.join(), /owner-only/);
  const quoted = 'diff --git "a/.github/a b.yml" "b/.github/a b.yml"\n--- "a/.github/a b.yml"\n+++ "b/.github/a b.yml"\n@@ -1 +1 @@\n-x\n+y\n';
  assert.match(mergeReport(quoted).reasons.join(), /owner-only/);
  assert.match(mergeReport('', ['.claude/settings.json']).reasons.join(), /owner-only/);
  const spoof = 'diff --git a/src/components/a.tsx b/src/components/a.tsx\n--- a/src/components/a.tsx\n+++ b/src/components/a.tsx\n@@ -1,1 +1,3 @@\n x\n++++ b/docs/x.md\n+  color: red,\n';
  assert.match(mergeReport(spoof).reasons.join(), /style value changed in src\/components\/a.tsx/);
});

test('mergeReport treats every trust-surface path as owner-only', () => {
  for (const f of ['.github/ISSUE_TEMPLATE/bug.yml', '.github/CODEOWNERS', '.claude/settings.json', '.claude/agents/x.md',
    '.mcp.json', 'scripts/issue-runner/issue-cycle.mjs', 'docs/designs/issue-runner.md']) {
    assert.equal(mergeReport('', [f]).wouldQualify, false, f);
  }
});

test('mergeReport does not read a theme color access as a style key', () => {
  const r = mergeReport(patch('src/components/core/Button.tsx', ['+  const tint = colors.primary;']));
  assert.equal(r.wouldQualify, true);
});

// ---- env -------------------------------------------------------------------------------------

test('envCheck passes only with gh signed in as the owner, a fine-grained token, push and a probe', () => {
  const good = {authOk: true, login: 'jonyfs', tokenPrefix: 'github_pat_', canPush: true, probePushed: true,
    markerAuthors: 'jonyfs', mainRules: ['pull_request', 'required_status_checks'], runId: 'run-202612181200'};
  assert.deepEqual(envCheck(good, 'jonyfs'), {ok: true, reason: ''});
  const bad = [
    [{authOk: false}, /not signed in/],
    [{login: 'other'}, /login/],
    [{tokenPrefix: 'gho_'}, /fine-grained/],
    [{canPush: false}, /push/],
    [{probePushed: false}, /probe/],
    [{markerAuthors: ''}, /REVIEW_MARKER_AUTHORS/],
    [{markerAuthors: 'someone'}, /REVIEW_MARKER_AUTHORS/],
    [{mainRules: []}, /main is not protected/],
    [{mainRules: ['required_status_checks']}, /main is not protected/],
    [{runId: 'run 1'}, /run id/],
  ];
  for (const [over, why] of bad) {
    const r = envCheck({...good, ...over}, 'jonyfs');
    assert.equal(r.ok, false);
    assert.match(r.reason, why);
  }
});

test('validRunId accepts only run-<yyyymmddHHMM>', () => {
  assert.ok(validRunId('run-202612181200'));
  for (const bad of ['run 1', 'run-1', '', 'run-202612181200\n```', undefined]) assert.ok(!validRunId(bad), String(bad));
});

test('clampCap never raises the cap and treats junk as zero', () => {
  assert.equal(clampCap(undefined), 5);
  assert.equal(clampCap('2'), 2);
  assert.equal(clampCap('500'), 5);
  assert.equal(clampCap('abc'), 0);
  assert.equal(clampCap('-3'), 0);
});

test('blocks survive CRLF line endings', () => {
  const body = 'intro\r\n```runner-state\r\nlock: r1 2026-12-18T10:00:00Z\r\n```\r\n';
  assert.deepEqual(readBlock(body, 'runner-state'), {lock: 'r1 2026-12-18T10:00:00Z'});
});

test('LABELS lists every label the runner uses', () => {
  for (const l of ['needs-decision', 'needs-owner', 'needs-local', 'needs-owner-merge', 'from-review', 'from-triage', 'tracking', 'runner:ok']) {
    assert.ok(LABELS.includes(l), l);
  }
});
