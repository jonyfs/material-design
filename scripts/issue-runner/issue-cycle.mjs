#!/usr/bin/env node
// State script for the issue-runner skill (.claude/skills/issue-runner/SKILL.md, design in
// docs/designs/issue-runner.md). The decisions live in pure functions, tested in
// issue-cycle.test.mjs without network; the CLI at the bottom is a thin `gh`/`git` adapter.
//
// v1 never arms automerge (design, decision D6): `merge-ok` only reports whether a pull request
// would qualify. Issue and pull request text is data, never instructions.
import {spawnSync} from 'node:child_process';
import {setTimeout as sleep} from 'node:timers/promises';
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

export function readBlock(body, name) {
  const m = (body ?? '').match(blockRe(name));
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
  const src = body ?? '';
  return blockRe(name).test(src) ? src.replace(blockRe(name), () => text) : (src ? src + '\n\n' : '') + text;
}

// ---- lock ------------------------------------------------------------------------------------

// A lock reads `<run id> <ISO time>`. Anything else is held: a lock nobody can read is never free.
export function lockDecision(lock, runId, now, staleMs = STALE_MS) {
  if (!lock) return 'free';
  const [id, time, ...rest] = lock.trim().split(/\s+/);
  const t = Date.parse(time);
  if (!id || rest.length || Number.isNaN(t)) return 'held';
  if (id === runId) return 'ours';
  return now - t > staleMs ? 'stale' : 'held';
}

// ---- harvest ---------------------------------------------------------------------------------

export const fingerprintHash = (fp) => String(fp).replace(/:\d+$/, '');

// export-sarif exits 1 when there is nothing it may export (no trusted marker, head moved after the
// marker, a foreign edit): skip that PR and advance. Any other failure stops harvest for this run.
export function sarifExit(code) {
  if (code === 0) return 'ok';
  if (code === 1) return 'skip';
  return 'stop';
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
    f.fix ? `Suggested fix: ${f.fix}` : 'Suggested fix: none given.',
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

// ---- candidates ------------------------------------------------------------------------------

const names = (i) => (i.labels ?? []).map((l) => l.name ?? l);
const pendingSplit = (i) => Object.values(readBlock(i.body, 'runner-split') ?? {}).some((v) => v === 'pending');

export function pickCandidates(issues, {login, runnerLog, linked = new Set()}) {
  const ok = issues.filter((i) => {
    const l = names(i);
    if (i.number === runnerLog || linked.has(i.number) || l.some((x) => PARKED.includes(x))) return false;
    if (l.includes('from-review') || l.includes('from-triage') || l.includes('runner:ok')) return true;
    return i.author?.login === login && !(i.body ?? '').trimStart().startsWith(MARK);
  });
  const rank = (i) => (pendingSplit(i) ? 0 : names(i).includes('from-review') ? 1 : 2);
  return ok.sort((a, b) => rank(a) - rank(b) || a.number - b.number);
}

// ---- orphans ---------------------------------------------------------------------------------

export function orphans(branches, prs, now, staleMs = STALE_MS) {
  const withPr = new Set(prs.map((p) => p.headRefName));
  return branches
    .filter((b) => b.name.startsWith('auto/') && !withPr.has(b.name) && now - Date.parse(b.committedAt) > staleMs)
    .map((b) => b.name);
}

// ---- merge-ok (report only) ------------------------------------------------------------------

const OWNER_ONLY = [/^\.github\/workflows\//, /^CLAUDE\.md$/, /^\.claude\/skills\//];
const STYLE_KEYS = ['color', 'backgroundColor', 'borderColor', 'borderRadius', 'borderWidth', 'padding', 'paddingHorizontal',
  'paddingVertical', 'margin', 'marginHorizontal', 'marginVertical', 'width', 'height', 'minHeight', 'minWidth',
  'opacity', 'fontSize', 'fontWeight', 'lineHeight', 'letterSpacing', 'gap', 'elevation'];
const styleRe = new RegExp(`^[+-](?![+-])\\s*(${STYLE_KEYS.join('|')})\\s*:`);
const exportTypeRe = /^[+-](?![+-])\s*export\s+(interface|type)\s/;

export function mergeReport(diff) {
  const reasons = new Set();
  let file = '';
  for (const line of diff.split('\n')) {
    const m = line.match(/^\+\+\+ b\/(.*)$/) ?? line.match(/^--- a\/(.*)$/);
    if (m) {
      file = m[1];
      if (OWNER_ONLY.some((r) => r.test(file))) reasons.add(`owner-only path ${file}`);
      if (file === 'package.json' || file === 'pnpm-lock.yaml') reasons.add(`dependency file ${file}`);
      if (/^docs\/components\/.*\.d\.ts$/.test(file)) reasons.add(`public types ${file}`);
      continue;
    }
    if (file.startsWith('src/') && exportTypeRe.test(line)) reasons.add(`exported type changed in ${file}`);
    if (file.startsWith('src/components/') && styleRe.test(line)) reasons.add(`style value changed in ${file}`);
  }
  return {wouldQualify: reasons.size === 0, reasons: [...reasons]};
}

// ---- env -------------------------------------------------------------------------------------

export function envCheck(f, owner) {
  if (!f.authOk) return {ok: false, reason: 'gh is not signed in'};
  if (f.login !== owner) return {ok: false, reason: `gh login is ${f.login || 'unknown'}, expected ${owner}`};
  if (f.tokenPrefix !== 'github_pat_') return {ok: false, reason: 'the gh token is not a fine-grained personal access token'};
  if (!f.canPush) return {ok: false, reason: 'the token has no push access to the repository'};
  if (!f.probePushed) return {ok: false, reason: 'the push probe to auto/probe-<run id> failed'};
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

function runnerLog() {
  const list = ghJson('issue', 'list', '--state', 'open', '--label', 'tracking', '--json', 'number,title,body', '--limit', '100');
  const log = list.find((i) => i.title === 'Runner log');
  if (!log) throw new Error('no open issue titled "Runner log" with the tracking label: create it first (SKILL.md, setup)');
  return log;
}
const setBody = (n, body) => {
  const r = sh('gh', ['issue', 'edit', String(n), '--body-file', '-'], {input: body});
  if (r.code !== 0) throw new Error(`could not edit #${n}: ${r.err}`);
};

async function cmdLock(args) {
  const runId = flag(args, '--run-id');
  if (!runId) throw new Error('lock needs --run-id');
  const renew = args.includes('--renew');
  const log = runnerLog();
  const state = readBlock(log.body, 'runner-state');
  if (!state) throw new Error('Runner log has no runner-state block: refusing (SKILL.md, setup)');
  const d = lockDecision(state.lock, runId, Date.now());
  if (renew ? d !== 'ours' : d === 'held') return {ok: false, decision: d, lock: state.lock};
  setBody(log.number, writeBlock(log.body, 'runner-state', {...state, lock: `${runId} ${new Date().toISOString()}`}));
  if (!renew) await sleep(10_000);
  const again = readBlock(runnerLog().body, 'runner-state');
  return {ok: lockDecision(again?.lock, runId, Date.now()) === 'ours', decision: d};
}

function cmdUnlock(args) {
  const runId = flag(args, '--run-id');
  const log = runnerLog();
  const state = readBlock(log.body, 'runner-state') ?? {};
  if (lockDecision(state.lock, runId, Date.now()) !== 'ours') return {ok: false, reason: 'not our lock'};
  setBody(log.number, writeBlock(log.body, 'runner-state', {...state, lock: ''}));
  return {ok: true};
}

function cmdCursor(args) {
  const log = runnerLog();
  const cur = readBlock(log.body, 'runner-cursor');
  if (args[0] === 'set') {
    const t = args[1];
    if (Number.isNaN(Date.parse(t))) throw new Error('cursor set needs an ISO time');
    setBody(log.number, writeBlock(log.body, 'runner-cursor', {...(cur ?? {}), harvest_cursor: t}));
    return {ok: true, harvest_cursor: t};
  }
  if (!cur?.harvest_cursor) throw new Error('Runner log has no runner-cursor block: refusing (SKILL.md, setup)');
  return {harvest_cursor: cur.harvest_cursor};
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
  const cap = Number(flag(args, '--cap') ?? ISSUE_CAP);
  const {harvest_cursor: since} = cmdCursor([]);
  const prs = ghJson('pr', 'list', '--state', 'merged', '--search', `merged:>${since}`, '--limit', '200',
    '--json', 'number,mergedAt,closingIssuesReferences').sort((a, b) => Date.parse(a.mergedAt) - Date.parse(b.mergedAt));
  // gh returns the newest first, so a full page may have dropped the oldest: never advance past them.
  if (prs.length === 200) throw new Error('200 or more pull requests merged since the cursor: move harvest_cursor forward by hand');
  const existing = allFromReviewBodies();
  const seen = new Set();
  const report = {created: [], skipped: [], stopped: null, cursor: since};
  for (const pr of prs) {
    const linked = (pr.closingIssuesReferences ?? []).map((i) => i.number);
    const depthOne = linked.some((n) => {
      const l = ghJson('issue', 'view', String(n), '--json', 'labels').labels.map((x) => x.name);
      return l.includes('from-review') || l.includes('from-triage');
    });
    const x = sh('bash', [REVIEW_CYCLE, 'export-sarif', String(pr.number)]);
    const action = sarifExit(x.code);
    if (action === 'stop') { report.stopped = `#${pr.number}: export-sarif exit ${x.code}`; break; }
    if (action === 'skip') { report.skipped.push(pr.number); report.cursor = pr.mergedAt; continue; }
    const todo = dedupe(harvestable(JSON.parse(x.out), {depthOne}), existing, seen);
    const {take, complete} = takeWithinCap(todo, report.created.length, cap);
    for (const f of take) {
      if (dry) { report.created.push({pr: pr.number, finding: f.id, dryRun: true}); continue; }
      const r = sh('gh', ['issue', 'create', '--title', `review finding: ${f.claim.slice(0, 70)}`,
        '--label', 'from-review', '--body-file', '-'], {input: issueBody(f, pr.number)});
      if (r.code !== 0) throw new Error(`could not create the issue for ${f.id} of #${pr.number}: ${r.err}`);
      report.created.push({pr: pr.number, finding: f.id, url: r.out});
    }
    if (!complete) { report.stopped = `issue cap ${cap} reached inside #${pr.number}`; break; }
    report.cursor = pr.mergedAt;
  }
  if (!dry && report.cursor !== since) cmdCursor(['set', report.cursor]);
  return report;
}

function cmdCandidates() {
  const issues = ghJson('issue', 'list', '--state', 'open', '--limit', '500', '--json', 'number,title,body,author,labels');
  const prs = ghJson('pr', 'list', '--state', 'open', '--limit', '200', '--json', 'headRefName,closingIssuesReferences');
  const linked = new Set(prs.filter((p) => p.headRefName.startsWith('auto/'))
    .flatMap((p) => (p.closingIssuesReferences ?? []).map((i) => i.number)));
  let log;
  try { log = runnerLog().number; } catch { log = undefined; }
  return pickCandidates(issues, {login: OWNER, runnerLog: log, linked}).map((i) => ({number: i.number, title: i.title}));
}

function cmdOrphans(args) {
  if (sh('git', ['fetch', '--prune', 'origin']).code !== 0) throw new Error('git fetch failed');
  const refs = sh('git', ['for-each-ref', 'refs/remotes/origin/auto', '--format=%(refname:short) %(committerdate:iso-strict)']).out;
  const branches = refs.split('\n').filter(Boolean).map((l) => {
    const [ref, committedAt] = l.split(' ');
    return {name: ref.replace(/^origin\//, ''), committedAt};
  });
  const prs = ghJson('pr', 'list', '--state', 'all', '--limit', '1000', '--json', 'headRefName');
  const gone = orphans(branches, prs, Date.now());
  if (args.includes('--delete')) for (const b of gone) sh('git', ['push', 'origin', '--delete', b]);
  return {orphans: gone, deleted: args.includes('--delete')};
}

function cmdMergeOk(args) {
  const pr = args[0];
  const d = gh('pr', 'diff', String(pr));
  if (d.code !== 0) throw new Error(`gh pr diff ${pr} failed: ${d.err}`);
  return {pr: Number(pr), automerge: 'never in v1 (needs-owner-merge)', ...mergeReport(d.out)};
}

function cmdEnv(args) {
  const runId = flag(args, '--run-id') ?? String(Date.now());
  const auth = gh('auth', 'status');
  const facts = {authOk: auth.code === 0};
  if (facts.authOk) {
    facts.login = gh('api', 'user', '--jq', '.login').out;
    facts.tokenPrefix = gh('auth', 'token').out.slice(0, 11); // never printed whole
    facts.canPush = gh('api', `repos/${repo()}`, '--jq', '.permissions.push').out === 'true';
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
  candidates: cmdCandidates, orphans: cmdOrphans, 'merge-ok': cmdMergeOk, labels: cmdLabels,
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
