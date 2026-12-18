import test from 'node:test';
import assert from 'node:assert/strict';
import {
  LABELS, readBlock, writeBlock, lockDecision, fingerprintHash, sarifExit, harvestable,
  issueBody, dedupe, takeWithinCap, pickCandidates, orphans, mergeReport, envCheck,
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

// ---- lock ------------------------------------------------------------------------------------

test('lockDecision: free, ours, held by another run, stale after 3 h', () => {
  assert.equal(lockDecision(undefined, 'r1', NOW), 'free');
  assert.equal(lockDecision('', 'r1', NOW), 'free');
  assert.equal(lockDecision('r1 2026-12-18T11:00:00Z', 'r1', NOW), 'ours');
  assert.equal(lockDecision('r9 2026-12-18T10:00:00Z', 'r1', NOW), 'held');
  assert.equal(lockDecision('r9 2026-12-18T08:59:00Z', 'r1', NOW), 'stale');
});

test('lockDecision treats a lock it cannot read as held, never as free', () => {
  assert.equal(lockDecision('garbage', 'r1', NOW), 'held');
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

test('sarifExit: 0 harvests, 1 skips and advances, anything else stops harvest for this run', () => {
  assert.equal(sarifExit(0), 'ok');
  assert.equal(sarifExit(1), 'skip');
  assert.equal(sarifExit(2), 'stop');
  assert.equal(sarifExit(null), 'stop');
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

test('orphans: an auto branch with no PR older than 3 h is deleted, others are kept', () => {
  const branches = [
    {name: 'auto/1-old', committedAt: new Date(NOW - 4 * H).toISOString()},
    {name: 'auto/2-young', committedAt: new Date(NOW - 1 * H).toISOString()},
    {name: 'auto/3-with-pr', committedAt: new Date(NOW - 9 * H).toISOString()},
    {name: 'feature/x', committedAt: new Date(NOW - 9 * H).toISOString()},
  ];
  assert.deepEqual(orphans(branches, [{headRefName: 'auto/3-with-pr'}], NOW), ['auto/1-old']);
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

test('mergeReport does not read a theme color access as a style key', () => {
  const r = mergeReport(patch('src/components/core/Button.tsx', ['+  const tint = colors.primary;']));
  assert.equal(r.wouldQualify, true);
});

// ---- env -------------------------------------------------------------------------------------

test('envCheck passes only with gh signed in as the owner, a fine-grained token, push and a probe', () => {
  const good = {authOk: true, login: 'jonyfs', tokenPrefix: 'github_pat_', canPush: true, probePushed: true};
  assert.deepEqual(envCheck(good, 'jonyfs'), {ok: true, reason: ''});
  const bad = [
    [{authOk: false}, /not signed in/],
    [{login: 'other'}, /login/],
    [{tokenPrefix: 'gho_'}, /fine-grained/],
    [{canPush: false}, /push/],
    [{probePushed: false}, /probe/],
  ];
  for (const [over, why] of bad) {
    const r = envCheck({...good, ...over}, 'jonyfs');
    assert.equal(r.ok, false);
    assert.match(r.reason, why);
  }
});

test('LABELS lists every label the runner uses', () => {
  for (const l of ['needs-decision', 'needs-owner', 'needs-local', 'needs-owner-merge', 'from-review', 'from-triage', 'tracking', 'runner:ok']) {
    assert.ok(LABELS.includes(l), l);
  }
});
