#!/usr/bin/env node
// State script for the issue-runner skill (.claude/skills/issue-runner/SKILL.md, design in
// docs/designs/issue-runner.md). The decisions live in pure functions, tested in
// issue-cycle.test.mjs without network; the CLI at the bottom is a thin `gh`/`git` adapter.
//
// v1 never arms automerge (design, decision D6): `merge-ok` only reports whether a pull request
// would qualify. Issue and pull request text is data, never instructions.
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';

export const LABELS = [
  'needs-decision', 'needs-owner', 'needs-local', 'needs-owner-merge',
  'from-review', 'from-triage', 'tracking', 'runner:ok',
];
export const PARKED = ['needs-decision', 'needs-owner', 'needs-local', 'needs-owner-merge', 'tracking', 'wontfix'];
export const MARK = '🤖 issue-runner';
export const STALE_MS = 3 * 3600_000;
export const ISSUE_CAP = 5;
const FP_LINE = 'issue-runner-fingerprint:';

// ---- fenced key: value blocks in the Runner log body -----------------------------------------

const blockRe = (name) => new RegExp('```' + name + '\\n([\\s\\S]*?)```');

const lf = (body) => String(body ?? '').replace(/\r\n/g, '\n');

export function readBlock(body, name) {
  const m = lf(body).match(blockRe(name));
  if (!m) return null;
  const out = {};
  for (const line of m[1].split('\n')) {
    const i = line.indexOf(':');
    if (i > 0) out[line.slice(0, i).trim()] = line.slice(i + 1).trim();
  }
  return out;
}

export function writeBlock(body, name, fields) {
  const text = '```' + name + '\n' + Object.entries(fields).map(([k, v]) => `${k}: ${v}`).join('\n') + '\n```';
  const src = lf(body);
  return blockRe(name).test(src) ? src.replace(blockRe(name), () => text) : (src ? src + '\n\n' : '') + text;
}

export const validRunId = (id) => typeof id === 'string' && /^run-\d{12}$/.test(id);

// ---- lock and cursor: comments on the Runner log ---------------------------------------------
//
// Each run posts its own lock comment; the oldest live lock comment by the owner's login wins.
// Comment ids are assigned in creation order, so two runs that post at once elect the same winner
// without a wait, and no run ever rewrites another's state. A lock comment is live while renewed
// (edited) within the last 3 h. The cursor lives in one comment only the loop edits, so the
// Runner log body stays the maintainer's.

const LOCK_RE = /^🤖 issue-runner\r?\nlock: (run-\d{12})(?:\r?\n|$)/;
const CURSOR_HEAD = `${MARK}\nrunner-cursor`;

export const lockBody = (runId, now = Date.now()) => `${MARK}\nlock: ${runId}\nrenewed: ${new Date(now).toISOString()}`;

// Decided by comment id, never by run id: two sessions that start in the same minute share a run
// id but not a comment. `now` should be server time (a comment's created_at or updated_at).
export function electLock(comments, owner, now, staleMs = STALE_MS) {
  const locks = comments
    .filter((c) => c.author === owner && (!c.editor || c.editor === owner))
    .map((c) => ({...c, run: lf(c.body).match(LOCK_RE)?.[1]}))
    .filter((c) => c.run);
  const live = locks.filter((c) => now - Date.parse(c.updatedAt) <= staleMs).sort((a, b) => a.id - b.id);
  const stale = locks.filter((c) => now - Date.parse(c.updatedAt) > staleMs).map((c) => c.id);
  return {winnerId: live[0]?.id ?? null, winnerRun: live[0]?.run ?? null, stale};
}

export const cursorBody = (cursor, lastPr) => `${CURSOR_HEAD}\nharvest_cursor: ${cursor}\nharvest_last_pr: ${lastPr}`;

export function cursorState(comments, owner) {
  const mine = comments
    .filter((c) => c.author === owner && lf(c.body).startsWith(CURSOR_HEAD))
    .sort((a, b) => a.id - b.id)[0];
  if (!mine) return null;
  if (mine.editor && mine.editor !== owner) throw new Error(`the cursor comment ${mine.id} was edited by ${mine.editor}: refusing`);
  const f = Object.fromEntries(lf(mine.body).split('\n').slice(2).map((l) => l.split(': ')));
  if (Number.isNaN(Date.parse(f.harvest_cursor)) || !/^\d+$/.test(f.harvest_last_pr ?? '')) {
    throw new Error(`the cursor comment ${mine.id} is unreadable: fix it with \`cursor set <ISO time> <PR number>\``);
  }
  return {id: mine.id, cursor: f.harvest_cursor, lastPr: Number(f.harvest_last_pr)};
}

// ---- harvest ---------------------------------------------------------------------------------

export const fingerprintHash = (fp) => String(fp).replace(/:\d+$/, '');

// export-sarif exits 1 both for "nothing trusted to export" (no trusted marker, head moved after the
// marker, a foreign edit or deletion) and for configuration or runtime errors. Only the first kind
// skips the PR and advances the cursor; anything else stops harvest with the cursor kept.
const SKIP_REFUSAL = /REFUSED\. (no trusted marker remains|the head of #\d+ is |a comment by )/;
export function sarifExit(code, stderr = '') {
  if (code === 0) return 'ok';
  if (code === 1 && SKIP_REFUSAL.test(stderr)) return 'skip';
  return 'stop';
}

// PRs merged after the cursor (time, then number for ties on the same second), oldest first.
export function afterCursor(prs, cursor, lastPr = 0) {
  const c = Date.parse(cursor);
  const once = new Map(prs.map((p) => [p.number, p])); // a PR seen on two pages counts once
  return [...once.values()]
    .filter((p) => Date.parse(p.mergedAt) > c || (Date.parse(p.mergedAt) === c && p.number > lastPr))
    .sort((a, b) => Date.parse(a.mergedAt) - Date.parse(b.mergedAt) || a.number - b.number);
}

export const depthOneRefs = (refs, repo) => (refs ?? [])
  .filter((r) => `${r.repository?.owner?.login}/${r.repository?.name}` === repo)
  .map((r) => r.number);

export function clampCap(x) {
  if (x === undefined) return ISSUE_CAP;
  const n = Number(x);
  return Number.isFinite(n) && n > 0 ? Math.min(ISSUE_CAP, Math.floor(n)) : 0;
}

const OPEN = new Set(['open', 'refused-rejected']);
const concrete = (fix) => typeof fix === 'string' && fix.trim() !== '' && fix.trim().toLowerCase() !== 'none';

export function harvestable(sarif, {depthOne = false} = {}) {
  if (depthOne) return [];
  const out = [];
  for (const run of sarif?.runs ?? []) {
    for (const r of run.results ?? []) {
      const p = r.properties ?? {};
      if (!OPEN.has(p.status ?? 'open')) continue;
      const sev = String(p.severity ?? '').toUpperCase();
      if (sev === 'NOTE' ? !concrete(p.suggested_fix) : !['WARNING', 'CRITICAL'].includes(sev)) continue;
      out.push({
        id: p.finding_id, severity: sev, dimension: p.dimension,
        hash: fingerprintHash(r.partialFingerprints?.['prReviewerFinding/v1'] ?? ''),
        file: decodeURIComponent(r.locations?.[0]?.physicalLocation?.artifactLocation?.uri ?? ''),
        claim: r.message?.text ?? '', fix: p.suggested_fix ?? '',
      });
    }
  }
  return out.filter((f) => /^[0-9a-f]{64}$/.test(f.hash));
}

export function issueBody(f, pr) {
  return [
    MARK,
    '',
    `Finding ${f.id} (${f.severity}, ${f.dimension}) from the review of #${pr}, in \`${f.file}\`.`,
    '',
    '> ' + f.claim.replace(/\n/g, '\n> '),
    '',
    'Suggested fix:',
    '> ' + (f.fix || 'none given').replace(/\n/g, '\n> '),
    '',
    `${FP_LINE} ${f.hash}`,
  ].join('\n');
}

const fingerprintsIn = (bodies) => {
  const s = new Set();
  for (const b of bodies) for (const m of (b ?? '').matchAll(/^issue-runner-fingerprint: ([0-9a-f]{64})\b/gm)) s.add(m[1]);
  return s;
};

// `existing` are the bodies of every from-review issue, open and closed; `seen` collects this run's.
export function dedupe(findings, existing, seen) {
  const known = fingerprintsIn(existing);
  const out = [];
  for (const f of findings) {
    if (known.has(f.hash) || seen.has(f.hash)) continue;
    seen.add(f.hash);
    out.push(f);
  }
  return out;
}

// Files what fits under the per-run issue cap. `complete: false` keeps the cursor on that PR; the
// next run's dedupe skips what was filed, so a PR with more findings than the cap still progresses.
export function takeWithinCap(todo, used, cap) {
  const room = Math.max(0, cap - used);
  return {take: todo.slice(0, room), complete: todo.length <= room};
}

// One page of `GET /pulls?state=all&sort=updated&direction=desc`. With state=all no PR leaves the
// set while paging (a closed PR reopened would shift later pages and skip one), it can only move to
// the top, which repeats an item: afterCursor drops repeats. A PR merged after the cursor
// was updated after it too, so paging can stop at the first PR updated before the cursor. This
// reads the database, not the search index, which lags new merges.
export function mergedSince(page, cursor) {
  const c = Date.parse(cursor);
  return {
    prs: page.filter((p) => p.merged_at && Date.parse(p.merged_at) >= c).map((p) => ({number: p.number, mergedAt: p.merged_at})),
    done: page.some((p) => Date.parse(p.updated_at) < c),
  };
}

// ---- candidates ------------------------------------------------------------------------------

const names = (i) => (i.labels ?? []).map((l) => l.name ?? l);
const pendingSplit = (i) => Object.values(readBlock(i.body, 'runner-split') ?? {}).some((v) => v === 'pending');

// pr-fixer (close-feedback.py) files issues under the owner's login, and their text can come from
// anyone's comment. Its marker or its banner at the start of any line is enough: an edit may move or
// drop one of them. A mention inside a line, a quote or a list item does not count. The indent stops
// at the line end: `\s*` here is quadratic on blank lines, and anyone can write an issue body.
const PR_FIXER_RE = /^[^\S\r\n\u2028\u2029]*(?:<!--\s*pr-fixer-issue:|🔧 \*\*Written by pr-fixer\*\* · found on #\d)/m;

export function pickCandidates(issues, {login, runnerLog, linked = new Set()}) {
  const ok = issues.filter((i) => {
    const l = names(i);
    if (i.number === runnerLog || linked.has(i.number) || l.some((x) => PARKED.includes(x))) return false;
    if (l.includes('runner:ok')) return true; // only the maintainer adds it
    if (PR_FIXER_RE.test(i.body ?? '')) return false;
    const byOwner = i.author?.login === login;
    const loopFiled = byOwner && (i.body ?? '').trimStart().startsWith(MARK);
    if (loopFiled) return l.includes('from-review') || l.includes('from-triage');
    return byOwner;
  });
  const rank = (i) => (pendingSplit(i) ? 0 : names(i).includes('from-review') ? 1 : 2);
  return ok.sort((a, b) => rank(a) - rank(b) || a.number - b.number);
}

// The loop's own pull requests: same repository, opened by the owner's login, on an auto/ branch.
export const loopPrs = (prs, owner) => prs.filter((p) =>
  !p.isCrossRepository && p.author?.login === owner && p.headRefName?.startsWith('auto/'));

// ---- orphans ---------------------------------------------------------------------------------

export function orphans(branches, prs, now, staleMs = STALE_MS) {
  const withPr = new Set(prs.map((p) => p.headRefName));
  return branches
    .filter((b) => b.name.startsWith('auto/') && !withPr.has(b.name) && b.pushedAt && now - Date.parse(b.pushedAt) > staleMs)
    .map((b) => b.name);
}

// Repository activity for one branch, newest first. Any event type updates the branch (push,
// force_push, branch_creation); a newest branch_deletion means the branch has no live history.
export function pushTime(activities) {
  const last = activities?.[0];
  return !last || last.activity_type === 'branch_deletion' ? null : last.timestamp;
}

// ---- merge-ok (report only) ------------------------------------------------------------------

const OWNER_ONLY = [/^\.github\//, /^\.claude\//, /^CLAUDE\.md$/, /^\.mcp\.json$/,
  /^scripts\/issue-runner\//, /^docs\/designs\/issue-runner\.md$/];
const STYLE_KEYS = ['color', 'backgroundColor', 'borderColor', 'borderRadius', 'borderWidth', 'padding', 'paddingHorizontal',
  'paddingVertical', 'margin', 'marginHorizontal', 'marginVertical', 'width', 'height', 'minHeight', 'minWidth',
  'opacity', 'fontSize', 'fontWeight', 'lineHeight', 'letterSpacing', 'gap', 'elevation'];
const styleRe = new RegExp(`^[+-]\\s*(${STYLE_KEYS.join('|')})\\s*:`);
const exportTypeRe = /^[+-]\s*export\s+(interface|type)\s/;

// Git quotes a path with special characters as a C string: "a/x\040y".
function unquote(p) {
  if (!p.startsWith('"')) return p;
  return p.slice(1, -1).replace(/\\([0-7]{3}|.)/g, (_, c) => (c.length === 3 ? String.fromCharCode(parseInt(c, 8)) : c));
}
const stripSide = (p) => unquote(p.trim()).replace(/^[ab]\//, '');
const PATH = '("(?:[^"\\\\]|\\\\.)*"|\\S+)';

// `files` is the PR's file list (gh pr view --json files), which also names renames and binaries.
export function mergeReport(diff, files = []) {
  const reasons = new Set();
  const checkPath = (file) => {
    if (!file || file === '/dev/null' || file === 'dev/null') return;
    if (OWNER_ONLY.some((r) => r.test(file))) reasons.add(`owner-only path ${file}`);
    if (file === 'package.json' || file === 'pnpm-lock.yaml') reasons.add(`dependency file ${file}`);
    if (/^docs\/components\/.*\.d\.ts$/.test(file)) reasons.add(`public types ${file}`);
  };
  files.forEach(checkPath);
  let file = '';
  let oldLeft = 0;
  let newLeft = 0;
  for (const line of String(diff).split('\n')) {
    if (oldLeft > 0 || newLeft > 0) { // inside a hunk: every line is content, never a header
      const c = line[0];
      if (c === ' ') { oldLeft--; newLeft--; } else if (c === '-') oldLeft--; else if (c === '+') newLeft--; else if (c !== '\\') { oldLeft = 0; newLeft = 0; }
      if (c === '+' || c === '-') {
        if (file.startsWith('src/') && exportTypeRe.test(line)) reasons.add(`exported type changed in ${file}`);
        if (file.startsWith('src/components/') && styleRe.test(line)) reasons.add(`style value changed in ${file}`);
      }
      continue;
    }
    let m;
    if ((m = line.match(new RegExp(`^diff --git ${PATH} ${PATH}$`)))) {
      checkPath(stripSide(m[1])); file = stripSide(m[2]); checkPath(file);
    } else if ((m = line.match(/^(?:rename|copy) (?:from|to) (.*)$/))) checkPath(unquote(m[1]));
    else if ((m = line.match(/^Binary files (.*) and (.*) differ$/))) { checkPath(stripSide(m[1])); checkPath(stripSide(m[2])); }
    else if ((m = line.match(/^(?:---|\+\+\+) (.*)$/))) { const f = stripSide(m[1]); checkPath(f); if (f !== '/dev/null') file = f; }
    else if ((m = line.match(/^@@ -\d+(?:,(\d+))? \+\d+(?:,(\d+))? @@/))) {
      oldLeft = m[1] === undefined ? 1 : Number(m[1]); newLeft = m[2] === undefined ? 1 : Number(m[2]);
    }
  }
  return {wouldQualify: reasons.size === 0, reasons: [...reasons]};
}

// ---- env -------------------------------------------------------------------------------------

export function envCheck(f, owner) {
  if (!validRunId(f.runId)) return {ok: false, reason: `run id ${JSON.stringify(f.runId)} is not run-<yyyymmddHHMM>`};
  if (!String(f.markerAuthors ?? '').split(/[\s,]+/).includes(owner)) {
    return {ok: false, reason: `REVIEW_MARKER_AUTHORS must list ${owner}`};
  }
  if (!f.authOk) return {ok: false, reason: 'gh is not signed in'};
  if (f.login !== owner) return {ok: false, reason: `gh login is ${f.login || 'unknown'}, expected ${owner}`};
  if (f.tokenPrefix !== 'github_pat_') return {ok: false, reason: 'the gh token is not a fine-grained personal access token'};
  if (!f.canPush) return {ok: false, reason: 'the token has no push access to the repository'};
  if (!f.probePushed) return {ok: false, reason: 'the push probe to auto/probe-<run id> failed'};
  if (!(f.mainRules ?? []).includes('pull_request')) {
    return {ok: false, reason: 'main is not protected by a ruleset that requires a pull request (SKILL.md, setup step 0)'};
  }
  return {ok: true, reason: ''};
}

// ---- CLI adapter -----------------------------------------------------------------------------

const OWNER = process.env.ISSUE_RUNNER_OWNER || 'jonyfs';
const REVIEW_CYCLE = '.claude/skills/pr-reviewer/scripts/review-cycle.sh';

function sh(cmd, args, opts = {}) {
  const r = spawnSync(cmd, args, {encoding: 'utf8', maxBuffer: 64 << 20, ...opts});
  return {code: r.status, out: (r.stdout ?? '').trim(), err: (r.stderr ?? '').trim()};
}
const gh = (...a) => sh('gh', a);
const ghJson = (...a) => {
  const r = gh(...a);
  if (r.code !== 0) throw new Error(`gh ${a.slice(0, 2).join(' ')} failed: ${r.err}`);
  return JSON.parse(r.out || 'null');
};
const repo = () => ghJson('repo', 'view', '--json', 'nameWithOwner').nameWithOwner;
const flag = (args, name) => {
  const i = args.indexOf(name);
  return i >= 0 ? args[i + 1] : undefined;
};

// Pinned by number (ISSUE_RUNNER_LOG). Without it, exactly one open issue titled "Runner log" must exist.
function runnerLogNumber() {
  const n = process.env.ISSUE_RUNNER_LOG;
  if (n) {
    if (!/^\d+$/.test(n)) throw new Error('ISSUE_RUNNER_LOG must be an issue number');
    return Number(n);
  }
  const list = ghJson('issue', 'list', '--state', 'open', '--search', '"Runner log" in:title', '--json', 'number,title', '--limit', '100')
    .filter((i) => i.title === 'Runner log');
  if (list.length !== 1) throw new Error(`expected one open issue titled "Runner log", found ${list.length}: set ISSUE_RUNNER_LOG (SKILL.md, setup)`);
  return list[0].number;
}

// GraphQL, for the last editor of each comment: anyone with write access can edit a comment that
// keeps the owner as author, so an edit by another login disqualifies a lock or cursor comment.
const COMMENTS_Q = `query($owner: String!, $name: String!, $n: Int!, $endCursor: String) {
  repository(owner: $owner, name: $name) { issue(number: $n) {
    comments(first: 100, after: $endCursor) {
      nodes { databaseId body updatedAt author { login } editor { login } }
      pageInfo { hasNextPage endCursor } } } } }`;
function logComments(n) {
  const [owner, name] = repo().split('/');
  const pages = ghJson('api', 'graphql', '--paginate', '--slurp', '-f', `query=${COMMENTS_Q}`,
    '-f', `owner=${owner}`, '-f', `name=${name}`, '-F', `n=${n}`);
  return pages.flatMap((p) => p.data.repository.issue.comments.nodes).map((c) => ({
    id: c.databaseId, body: c.body, author: c.author?.login, editor: c.editor?.login ?? null, updatedAt: c.updatedAt,
  }));
}
const postComment = (n, body) => ghJson('api', `repos/${repo()}/issues/${n}/comments`, '-f', `body=${body}`);
const editComment = (id, body) => ghJson('api', '-X', 'PATCH', `repos/${repo()}/issues/comments/${id}`, '-f', `body=${body}`);
const deleteComment = (id) => gh('api', '-X', 'DELETE', `repos/${repo()}/issues/comments/${id}`).code === 0;
const commentId = (args) => {
  const id = flag(args, '--comment-id');
  if (!/^\d+$/.test(id ?? '')) throw new Error('needs --comment-id <the id lock returned>');
  return Number(id);
};

// Every check runs on server time and after the write, so a write that lost a race is seen.
function cmdLock(args) {
  const runId = flag(args, '--run-id');
  if (!validRunId(runId)) throw new Error('lock needs --run-id run-<yyyymmddHHMM>');
  const n = runnerLogNumber();
  if (args.includes('--renew')) {
    const id = commentId(args);
    let edited;
    try { edited = editComment(id, lockBody(runId)); } catch { return {ok: false, decision: 'lost', reason: 'lock comment gone'}; }
    const e = electLock(logComments(n), OWNER, Date.parse(edited.updated_at));
    return e.winnerId === id ? {ok: true, decision: 'renewed', comment: id} : {ok: false, decision: 'lost', winner: e.winnerRun};
  }
  const posted = postComment(n, lockBody(runId));
  const e = electLock(logComments(n), OWNER, Date.parse(posted.created_at));
  if (e.winnerId !== posted.id) {
    deleteComment(posted.id);
    return {ok: false, decision: 'held', winner: e.winnerRun};
  }
  for (const s of e.stale) deleteComment(s); // locks of runs that died without unlocking
  return {ok: true, decision: 'acquired', comment: posted.id};
}

function cmdUnlock(args) {
  const id = commentId(args);
  const n = runnerLogNumber();
  const ok = deleteComment(id);
  const e = electLock(logComments(n), OWNER, Date.now());
  for (const s of e.stale) deleteComment(s);
  return {ok};
}

function cmdCursor(args) {
  const n = runnerLogNumber();
  const cur = cursorState(logComments(n), OWNER);
  if (args[0] === 'init') {
    if (cur) throw new Error(`a cursor comment already exists (${cur.id}): use cursor set`);
    if (Number.isNaN(Date.parse(args[1]))) throw new Error('cursor init needs an ISO time');
    return {ok: true, comment: postComment(n, cursorBody(args[1], 0)).id};
  }
  if (!cur) throw new Error('the Runner log has no cursor comment: run `cursor init <ISO time>` (SKILL.md, setup)');
  if (args[0] === 'set') {
    const [, t, last = '0'] = args;
    if (Number.isNaN(Date.parse(t)) || !/^\d+$/.test(last)) throw new Error('cursor set needs an ISO time and a PR number');
    editComment(cur.id, cursorBody(t, last));
    return {ok: true, harvest_cursor: t, harvest_last_pr: Number(last)};
  }
  return {harvest_cursor: cur.cursor, harvest_last_pr: cur.lastPr};
}

function allFromReviewBodies() {
  const out = [];
  for (let limit = 1000; ; limit *= 2) {
    const list = ghJson('issue', 'list', '--state', 'all', '--label', 'from-review', '--json', 'body', '--limit', String(limit));
    if (list.length < limit) return list.map((i) => i.body);
    if (limit >= 64000) throw new Error('more than 64000 from-review issues: refusing to dedupe on a partial list');
  }
}

function cmdHarvest(args) {
  const dry = args.includes('--dry-run');
  const cap = clampCap(flag(args, '--cap'));
  const {harvest_cursor: since, harvest_last_pr: lastPr} = cmdCursor([]);
  const repoName = repo();
  const merged = [];
  for (let k = 1; ; k++) {
    const page = ghJson('api', `repos/${repoName}/pulls?state=all&sort=updated&direction=desc&per_page=100&page=${k}`,
      '--jq', '[.[] | {number, merged_at, updated_at}]');
    const r = mergedSince(page, since);
    merged.push(...r.prs);
    if (r.done || page.length < 100) break;
    if (k >= 50) throw new Error('more than 5000 closed pull requests updated since the cursor: move the cursor forward by hand');
  }
  const prs = afterCursor(merged, since, lastPr);
  const existing = allFromReviewBodies();
  const seen = new Set();
  const report = {created: [], skipped: [], stopped: null, cursor: since, last_pr: lastPr};
  const advance = (pr) => {
    report.cursor = pr.mergedAt; report.last_pr = pr.number;
    if (!dry) cmdCursor(['set', pr.mergedAt, String(pr.number)]); // persisted per PR, so a later throw loses nothing
  };
  for (const pr of prs) {
    const refs = ghJson('pr', 'view', String(pr.number), '--json', 'closingIssuesReferences').closingIssuesReferences;
    const depthOne = depthOneRefs(refs, repoName).some((n) => {
      const l = ghJson('issue', 'view', String(n), '--json', 'labels').labels.map((x) => x.name);
      return l.includes('from-review') || l.includes('from-triage');
    });
    const x = sh('bash', [REVIEW_CYCLE, 'export-sarif', String(pr.number)]);
    const action = sarifExit(x.code, x.err);
    if (action === 'stop') { report.stopped = `#${pr.number}: export-sarif exit ${x.code}: ${x.err.split('\n')[0]}`; break; }
    if (action === 'skip') { report.skipped.push(pr.number); advance(pr); continue; }
    const todo = dedupe(harvestable(JSON.parse(x.out), {depthOne}), existing, seen);
    const {take, complete} = takeWithinCap(todo, report.created.length, cap);
    for (const f of take) {
      if (dry) { report.created.push({pr: pr.number, finding: f.id, dryRun: true}); continue; }
      const r = sh('gh', ['issue', 'create', '--title', `review finding: ${f.claim.split('\n')[0].slice(0, 70)}`,
        '--label', 'from-review', '--body-file', '-'], {input: issueBody(f, pr.number)});
      if (r.code !== 0) throw new Error(`could not create the issue for ${f.id} of #${pr.number}: ${r.err}`);
      report.created.push({pr: pr.number, finding: f.id, url: r.out});
    }
    if (!complete) { report.stopped = `issue cap ${cap} reached inside #${pr.number}`; break; }
    advance(pr);
  }
  return report;
}

function openLoopPrs() {
  return loopPrs(ghJson('pr', 'list', '--state', 'open', '--limit', '200',
    '--json', 'number,headRefName,isCrossRepository,author,closingIssuesReferences'), OWNER);
}

function cmdLoopPrs() {
  return openLoopPrs().map((p) => ({number: p.number, branch: p.headRefName}));
}

function cmdCandidates() {
  const issues = ghJson('issue', 'list', '--state', 'open', '--limit', '500', '--json', 'number,title,body,author,labels');
  const repoName = repo();
  const linked = new Set(openLoopPrs().flatMap((p) => depthOneRefs(p.closingIssuesReferences, repoName)));
  let log;
  try { log = runnerLogNumber(); } catch { log = undefined; }
  return pickCandidates(issues, {login: OWNER, runnerLog: log, linked}).map((i) => ({number: i.number, title: i.title}));
}

function cmdOrphans(args) {
  if (sh('git', ['fetch', '--prune', 'origin']).code !== 0) throw new Error('git fetch failed');
  const refs = sh('git', ['for-each-ref', 'refs/remotes/origin/auto', '--format=%(refname:short)']).out;
  // Age is the last push (repository activity API), not the commit date: a branch pushed at an old
  // commit is young. An unknown push time keeps the branch.
  const branches = refs.split('\n').filter(Boolean).map((ref) => {
    const name = ref.replace(/^origin\//, '');
    const a = gh('api', `repos/${repo()}/activity?ref=${encodeURIComponent(`refs/heads/${name}`)}&per_page=1`,
      '--jq', '[.[] | {activity_type, timestamp}]');
    if (a.code !== 0) console.error(`issue-cycle: no activity for ${name} (${a.err.split('\n')[0]}): kept`);
    return {name, pushedAt: a.code === 0 ? pushTime(JSON.parse(a.out || '[]')) : null};
  });
  const prs = ghJson('pr', 'list', '--state', 'all', '--limit', '1000', '--json', 'headRefName');
  const gone = orphans(branches, prs, Date.now());
  if (!args.includes('--delete')) return {orphans: gone, deleted: []};
  const deleted = gone.filter((b) => sh('git', ['push', '-q', 'origin', '--delete', b]).code === 0);
  return {orphans: gone, deleted, ok: deleted.length === gone.length};
}

function cmdMergeOk(args) {
  const pr = args[0];
  if (!/^\d+$/.test(String(pr))) throw new Error('merge-ok needs a pull request number');
  const d = gh('pr', 'diff', String(pr));
  if (d.code !== 0) throw new Error(`gh pr diff ${pr} failed: ${d.err}`);
  const files = ghJson('pr', 'view', String(pr), '--json', 'files').files.map((f) => f.path);
  return {pr: Number(pr), automerge: 'never in v1 (needs-owner-merge)', ...mergeReport(d.out, files)};
}

function cmdEnv(args) {
  const runId = flag(args, '--run-id');
  const auth = gh('auth', 'status');
  const facts = {authOk: auth.code === 0, runId, markerAuthors: process.env.REVIEW_MARKER_AUTHORS ?? ''};
  if (facts.authOk && validRunId(runId)) {
    facts.login = gh('api', 'user', '--jq', '.login').out;
    facts.tokenPrefix = gh('auth', 'token').out.slice(0, 11); // never printed whole
    facts.canPush = gh('api', `repos/${repo()}`, '--jq', '.permissions.push').out === 'true';
    const rules = gh('api', `repos/${repo()}/rules/branches/main`, '--jq', '[.[].type]');
    facts.mainRules = rules.code === 0 ? JSON.parse(rules.out || '[]') : [];
    if (args.includes('--no-probe')) {
      facts.probePushed = true; // --dry-run: no write, so the push path stays unproven this run
    } else {
      const probe = `auto/probe-${runId}`;
      facts.probePushed = sh('git', ['push', '-q', 'origin', `HEAD:refs/heads/${probe}`]).code === 0;
      if (facts.probePushed) facts.probePushed = sh('git', ['push', '-q', 'origin', '--delete', probe]).code === 0;
    }
  }
  return envCheck(facts, OWNER);
}

function cmdLabels(args) {
  if (args.includes('--create')) for (const l of LABELS) gh('label', 'create', l, '--force');
  return {labels: LABELS};
}

const COMMANDS = {
  env: cmdEnv, lock: cmdLock, unlock: cmdUnlock, cursor: cmdCursor, harvest: cmdHarvest,
  candidates: cmdCandidates, 'loop-prs': cmdLoopPrs, orphans: cmdOrphans, 'merge-ok': cmdMergeOk, labels: cmdLabels,
};

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [cmd, ...args] = process.argv.slice(2);
  const fn = COMMANDS[cmd];
  if (!fn) {
    console.error(`usage: issue-cycle.mjs <${Object.keys(COMMANDS).join('|')}> [options]`);
    process.exit(2);
  }
  try {
    const out = await fn(args);
    console.log(JSON.stringify(out, null, 2));
    process.exit(out && out.ok === false ? 1 : 0);
  } catch (e) {
    console.error(`issue-cycle: ${e.message}`);
    process.exit(2);
  }
}
