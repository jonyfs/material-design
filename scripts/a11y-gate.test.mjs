// The accessibility gate, `.storybook/a11y-gate.json`: how it sets a story's level, that it matches the story files,
// and that it only grows. This runs in `pnpm test`, so CI enforces it. See docs/a11y-gate-plan.md.
import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {globSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {dirname, join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {resolveA11y, weakened} from '../.storybook/a11y-gate.ts';

const LIST = '.storybook/a11y-gate.json';
const gate = JSON.parse(readFileSync(LIST, 'utf8'));

const sample = {
  pending: {'src/A.stories.tsx': {'a--bad': ['list']}},
  exceptions: {'a--no-name': {rulesOff: ['button-name']}, 'a--one-rule': {runOnly: ['list']}, 'a--off': {off: true}},
};
const resolve = (id, a11y = {test: 'todo'}, more = {}) => resolveA11y(sample, {id, title: 'A', ...more}, a11y);

test('a story that no list names is gated, also in a file with pending stories', () => {
  assert.equal(resolve('new--default').test, 'error');
  assert.equal(resolve('a--good').test, 'error');
});
test('a pending story keeps todo, unless its own parameters say error', () => {
  assert.equal(resolve('a--bad').test, 'todo');
  assert.equal(resolve('a--bad', {test: 'error'}).test, 'error');
});
test('STORYBOOK_A11Y_ALL gates pending stories too', () => {
  assert.equal(resolveA11y(sample, {id: 'a--bad', title: 'A'}, {test: 'todo'}, true).test, 'error');
});
test('a listed exception keeps its parameters', () => {
  const config = {rules: [{id: 'button-name', enabled: false}]};
  assert.deepEqual(resolve('a--no-name', {test: 'todo', config}), {test: 'error', config});
  assert.equal(resolve('a--off', {test: 'off'}).test, 'off');
  assert.equal(resolve('a--off').test, 'error', 'the exception does nothing once the story drops its own off');
  assert.equal(resolve('a--one-rule', {test: 'error', options: {runOnly: {type: 'rule', values: ['list']}}}).test, 'error');
});
test('a story cannot narrow its own check outside the exceptions list', () => {
  const off = {rules: [{id: 'button-name', enabled: false}]};
  for (const [name, a11y] of Object.entries({
    off: {test: 'off'},
    disable: {disable: true},
    ruleInConfig: {config: off},
    ruleInOptions: {options: {rules: {'button-name': {enabled: false}}}},
    runOnly: {options: {runOnly: ['list']}},
    runOnlyTag: {options: {runOnly: 'wcag2a'}},
    context: {context: {exclude: ['.x']}},
    ruleSelector: {config: {rules: [{id: 'button-name', selector: '.nothing'}]}},
    ruleReviewOnFail: {config: {rules: [{id: 'button-name', reviewOnFail: true}]}},
    ruleChecks: {config: {rules: [{id: 'button-name', any: [], all: [], none: []}]}},
    checks: {config: {checks: [{id: 'aria-label', evaluate: 'function () { return true; }'}]}},
  })) for (const id of ['a--good', 'a--bad']) assert.throws(() => resolve(id, a11y), /narrows its accessibility check/, `${id} ${name}`);
  assert.throws(() => resolve('a--no-name', {config: {rules: [...off.rules, {id: 'list', enabled: false}]}}), /rule list off/);
  assert.throws(() => resolve('a--good', {test: 'todo'}, {manual: true}), /manual/);
  assert.throws(() => resolve('a--good', {test: 'todo'}, {ghostStories: true}), /ghostStories/);
});
test('weakened reports every way the lists can grow, and nothing when they shrink', () => {
  const change = (fn) => { const next = structuredClone(sample); fn(next); return weakened(sample, next).length; };
  assert.equal(change(() => {}), 0);
  assert.equal(change((g) => { g.pending = {}; g.exceptions = {}; }), 0);
  assert.equal(change((g) => { g.pending['src/A.stories.tsx']['a--good'] = ['list']; }), 1);
  assert.equal(change((g) => { g.pending['src/A.stories.tsx']['a--bad'].push('button-name'); }), 1, 'a pending story that fails one more rule');
  assert.equal(change((g) => { g.pending['src/B.stories.tsx'] = {'b--default': ['list']}; }), 1);
  assert.equal(change((g) => { g.exceptions['a--good'] = {rulesOff: ['list']}; }), 1);
  assert.equal(change((g) => { g.exceptions['a--no-name'].rulesOff.push('list'); }), 1);
  assert.equal(change((g) => { g.exceptions['a--one-rule'].runOnly = ['region']; }), 1);
  assert.equal(change((g) => { g.exceptions['a--one-rule'].off = true; }), 1);
});

/** The index Storybook builds, from which the story test run takes its ids, titles and tags. Built once, for both tests below. */
let index;
const storyEntries = () => (index ??= (async () => {
  process.env.STORYBOOK_DISABLE_TELEMETRY = '1';
  const {buildIndex} = await import('storybook/internal/core-server');
  const {entries} = await buildIndex({configDir: '.storybook'});
  return Object.values(entries).filter((e) => e.type === 'story').map((e) => ({...e, file: e.importPath.replace(/^\.\//, '')}));
})());

/** Stories the run leaves out: Vitest takes the stories that have the `test` tag in the index, which every story inherits. */
const leftOut = (entries) => entries.filter((e) => !e.tags.includes('test')).map((e) => e.id);

test('a story without the test tag is left out of the run', () => {
  assert.deepEqual(leftOut([{id: 'a--on', tags: ['dev', 'test']}, {id: 'a--off', tags: ['dev']}]), ['a--off']);
});

test('every entry names an existing story, and a pending story names its rules', async () => {
  const entries = await storyEntries();
  const titles = new Map();
  const ids = new Map();
  for (const {id, title, file} of entries) {
    assert.ok(!titles.has(title) || titles.get(title) === file, `${file}: the title ${title} is used by another file, so both would share story ids`);
    titles.set(title, file);
    ids.set(id, file);
  }
  const indexed = new Set(ids.values());
  for (const path of globSync('src/**/*.stories.{ts,tsx}')) {
    const file = path.replaceAll('\\', '/');
    assert.ok(indexed.has(file), `${file}: has no story in the Storybook index, so none of it is checked`);
  }
  for (const [file, stories] of Object.entries(gate.pending)) {
    assert.ok(Object.keys(stories).length, `${file}: empty, remove it`);
    for (const [id, rules] of Object.entries(stories)) {
      assert.equal(ids.get(id), file, `${id}: no such story in ${file}, remove it`);
      assert.ok(rules.length, `${id}: name the rules it fails`);
    }
  }
  for (const key of Object.keys(gate.exceptions)) assert.ok(titles.has(key) || ids.has(key), `${key}: no such story, remove it`);
});

test('no story is left out of the test run', async () => {
  assert.deepEqual(leftOut(await storyEntries()), [], 'a story without the test tag is not checked for accessibility');
  /* A stricter guard: a tag only spread in from another object is seen by neither the index nor Vitest's selection, so that
     story still runs, but `!test` is not allowed in source at all. */
  for (const file of [...globSync('src/**/*.{ts,tsx}'), '.storybook/preview.tsx']) {
    assert.doesNotMatch(readFileSync(file, 'utf8'), /(['"`])!test\1/, `${file}: the !test tag takes stories out of the accessibility check`);
  }
});

const gitIn = (cwd) => (...args) => execFileSync('git', args, {cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe']});

/**
 * The commit this change starts from. On a laptop, the merge base with origin/main. In CI, the commit before the push, so
 * that every commit of a push is compared; else (a pull request, or a new branch) the first parent of the checked-out commit.
 */
function baseCommit(git, env) {
  if (!env.CI) {
    try { return git('merge-base', 'HEAD', 'origin/main').trim(); } catch { return undefined; }
  }
  const before = env.GITHUB_EVENT_NAME === 'push' ? JSON.parse(readFileSync(env.GITHUB_EVENT_PATH, 'utf8')).before : undefined;
  // CI checks out one commit, so an earlier one is known by name but has to be fetched.
  const base = before && !/^0+$/.test(before) ? before : git('cat-file', '-p', 'HEAD').match(/^parent (\w+)$/m)[1];
  try { git('cat-file', '-e', `${base}^{commit}`); } catch { git('fetch', '--quiet', '--no-tags', '--depth=1', 'origin', base); }
  return base;
}

/** The list as `base` has it. The list is on main, so a base without it at `LIST` means it was moved, and nothing to compare with. */
function baseList(git, base) {
  assert.ok(git('ls-tree', '--name-only', base, '--', LIST).trim(), `${base.slice(0, 7)} has no ${LIST}: the list was moved or renamed, so it cannot be compared`);
  return JSON.parse(git('show', `${base}:${LIST}`));
}

/** A throwaway repository; `commit` writes the files and returns the new commit. */
function repo(t) {
  const dir = mkdtempSync(join(tmpdir(), 'a11y-gate-'));
  t.after(() => rmSync(dir, {recursive: true, force: true}));
  const git = gitIn(dir);
  git('init', '--quiet');
  const commit = (files) => {
    for (const [file, value] of Object.entries(files)) {
      mkdirSync(dirname(join(dir, file)), {recursive: true});
      writeFileSync(join(dir, file), JSON.stringify(value));
    }
    git('add', '.');
    git('-c', 'user.name=t', '-c', 'user.email=t@example.com', '-c', 'commit.gpgsign=false', 'commit', '--quiet', '--no-verify', '-m', 'c');
    return git('rev-parse', 'HEAD').trim();
  };
  return {dir, git, commit};
}

test('in CI a push is compared with the commit before it, not only the last parent', (t) => {
  const {dir, git, commit} = repo(t);
  const before = commit({[LIST]: sample});
  const grown = commit({[LIST]: {...sample, exceptions: {...sample.exceptions, 'a--new': {off: true}}}});
  commit({other: 1});
  const env = (name, event) => {
    writeFileSync(join(dir, '.git/event.json'), JSON.stringify(event));
    return {CI: 'true', GITHUB_EVENT_NAME: name, GITHUB_EVENT_PATH: join(dir, '.git/event.json')};
  };
  assert.equal(baseCommit(git, env('push', {before})), before);
  assert.equal(baseCommit(git, env('push', {before: '0'.repeat(40)})), grown, 'a new branch');
  assert.equal(baseCommit(git, env('pull_request', {before})), grown);

  // As CI checks out: one commit, so the base is fetched.
  const clone = `${dir}-shallow`;
  t.after(() => rmSync(clone, {recursive: true, force: true}));
  git('clone', '--quiet', '--depth=1', pathToFileURL(dir).href, clone);
  const shallow = gitIn(clone);
  assert.deepEqual(baseList(shallow, baseCommit(shallow, env('push', {before}))), sample);
});

test('a base that has the list under another path fails the comparison', (t) => {
  const {git, commit} = repo(t);
  const moved = commit({'elsewhere/gate.json': sample});
  assert.throws(() => baseList(git, moved), /moved or renamed/);
  assert.deepEqual(baseList(git, commit({[LIST]: sample})), sample);
});

test('the gate only grows', (t) => {
  const git = gitIn('.');
  const base = baseCommit(git, process.env);
  if (!base) return t.skip('no origin/main to compare with');
  assert.deepEqual(weakened(baseList(git, base), gate), [], 'fix the violation instead of listing it');
});
