// The accessibility gate, `.storybook/a11y-gate.json`: how it sets a story's level, that it matches the story files,
// and that it only grows. This runs in `pnpm test`, so CI enforces it. See docs/a11y-gate-plan.md.
import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {globSync, readFileSync} from 'node:fs';
import {storyNameFromExport, toId} from 'storybook/internal/csf';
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

test('every entry names an existing story, and a pending story names its rules', () => {
  const titles = new Set();
  const ids = new Map();
  for (const path of globSync('src/**/*.stories.{ts,tsx}')) {
    const file = path.replaceAll('\\', '/');
    const source = readFileSync(file, 'utf8');
    const title = source.match(/^\s*(?:const meta\b.*)?\btitle:\s*(['"])(.+?)\1/m)?.[2];
    assert.ok(title, `${file}: no literal title`);
    assert.ok(!titles.has(title), `${file}: the title ${title} is used by another file, so both would share story ids`);
    titles.add(title);
    for (const [, name] of source.matchAll(/^export const (\w+)/gm)) ids.set(toId(title, storyNameFromExport(name)), file);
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

test('no story is left out of the test run', () => {
  /* Vitest runs the stories that have the `test` tag, which every story inherits. Without it nothing runs, so nothing would fail. */
  for (const file of [...globSync('src/**/*.{ts,tsx}'), '.storybook/preview.tsx']) {
    assert.doesNotMatch(readFileSync(file, 'utf8'), /(['"`])!test\1/, `${file}: the !test tag takes stories out of the accessibility check`);
  }
});

const git = (...args) => execFileSync('git', args, {encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe']});

/** The commit this change starts from: in CI the first parent of the checked-out commit, else the merge base with origin/main. */
function baseCommit() {
  if (!process.env.CI) {
    try { return git('merge-base', 'HEAD', 'origin/main').trim(); } catch { return undefined; }
  }
  // CI checks out one commit, so its parent is known by name but has to be fetched.
  const parent = git('cat-file', '-p', 'HEAD').match(/^parent (\w+)$/m)[1];
  try { git('cat-file', '-e', `${parent}^{commit}`); } catch { git('fetch', '--quiet', '--no-tags', '--depth=1', 'origin', parent); }
  return parent;
}

test('the gate only grows', (t) => {
  const base = baseCommit();
  if (!base) return t.skip('no origin/main to compare with');
  if (!git('ls-tree', '--name-only', base, '--', LIST).trim()) return t.skip(`${base.slice(0, 7)} has no ${LIST} yet`);
  assert.deepEqual(weakened(JSON.parse(git('show', `${base}:${LIST}`)), gate), [], 'fix the violation instead of listing it');
});
