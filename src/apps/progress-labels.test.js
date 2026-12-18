import test from 'node:test';
import assert from 'node:assert';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));

/*
 * #232: CircularProgress defaults its name to "Loading". That is right for a spinner, but a ring that shows a
 * value (capacity, quota, score) must say what it measures. Every determinate ring in the apps carries its own
 * `accessibilityLabel`, unless it draws through `renderArc` inside a wrapper that already is the progressbar.
 */
const walk = (dir) => fs.readdirSync(dir, {withFileTypes: true}).flatMap((e) => (e.isDirectory() ? walk(path.join(dir, e.name)) : [path.join(dir, e.name)]));

/** The props of each `<CircularProgress ...>` opening tag, braces balanced so arrow functions in props do not end it. */
function openingTags(text) {
  const tags = [];
  let i = text.indexOf('<CircularProgress');
  while (i !== -1) {
    let depth = 0;
    let j = i + '<CircularProgress'.length;
    for (; j < text.length; j++) {
      const c = text[j];
      if (c === '{') depth++;
      else if (c === '}') depth--;
      else if (c === '>' && depth === 0) break;
    }
    tags.push(text.slice(i, j + 1));
    i = text.indexOf('<CircularProgress', j);
  }
  return tags;
}

test('every determinate CircularProgress in the apps says what it measures', () => {
  const files = walk(here).filter((f) => /\.tsx$/.test(f) && !/\.stories\.tsx$/.test(f));
  const unnamed = [];
  let seen = 0;
  for (const f of files) {
    for (const tag of openingTags(fs.readFileSync(f, 'utf8'))) {
      if (!/\bvalue=/.test(tag)) continue;
      seen++;
      if (/\baccessibilityLabel=/.test(tag) || /\brenderArc=/.test(tag)) continue;
      unnamed.push(`${path.relative(here, f)}: ${tag.replace(/\s+/g, ' ').slice(0, 80)}`);
    }
  }
  assert.ok(seen >= 5, `expected to find the app rings, found ${seen}`);
  assert.deepStrictEqual(unnamed, [], 'a determinate ring without accessibilityLabel is announced as "Loading"');
});
