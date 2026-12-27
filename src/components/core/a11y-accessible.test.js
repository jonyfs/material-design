import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

/* On iOS a View that only carries accessibilityRole/accessibilityLabel is not an accessibility element, so
   VoiceOver walks into its children and the name is never read (#230). Every labelled View in Badge and
   Avatar must say `accessible`. react-native-web does not map `accessible` to a tab stop (checked in the
   Avatar and Badge stories), so this costs nothing on the web. Source-level, as in badge-role.test.js,
   because the web build cannot observe a native-only prop. */
const read = (f) => readFileSync(new URL(f, import.meta.url), 'utf8');

/** Each JSX opening tag that sets accessibilityLabel, as text. A list is left out on purpose: an accessible
 *  container becomes ONE element on iOS and hides its items, so AvatarGroup's list must stay non-accessible. */
function labelledTags(src) {
  return [...src.matchAll(/<View\b[^>]*?accessibilityLabel=[^>]*>/gs)].map((m) => m[0]).filter((t) => !/accessibilityRole="list"/.test(t));
}

for (const file of ['./Badge.tsx', './Avatar.tsx']) {
  test(`${file}: every labelled View is accessible`, () => {
    const tags = labelledTags(read(file));
    assert.ok(tags.length >= 2, `expected labelled Views in ${file}`);
    for (const t of tags) assert.match(t, /\baccessible\b/, t.slice(0, 80));
  });
}

test('AvatarGroup list is not collapsed into one element', () => {
  const list = [...read('./Avatar.tsx').matchAll(/<View\b[^>]*?accessibilityRole="list"[^>]*>/gs)].map((m) => m[0]);
  assert.equal(list.length, 1);
  assert.doesNotMatch(list[0], /\baccessible\b/);
});

test('Badge pill grows with the text instead of a fixed height (#230)', () => {
  const src = read('./Badge.tsx');
  assert.match(src, /pill: \{[^}]*minHeight: 16/);
  assert.doesNotMatch(src, /pill: \{[^}]*[^n]height: 16/i);
});

test('Rating display is one element and its radio group is not (#485)', () => {
  const tags = labelledTags(read('../forms/Rating.tsx'));
  const image = tags.filter((t) => /accessibilityRole="image"/.test(t));
  const group = tags.filter((t) => /accessibilityRole="radiogroup"/.test(t));
  assert.equal(image.length, 1);
  assert.match(image[0], /\baccessible\b/);
  assert.equal(group.length, 1);
  assert.doesNotMatch(group[0], /\baccessible\b/);
});
