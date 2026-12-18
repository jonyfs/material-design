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

/** Index just past the string literal that opens at `i` (quote, apostrophe or backtick with `${}` holes). */
function skipString(text, i) {
  const q = text[i];
  for (let j = i + 1; j < text.length; j++) {
    if (text[j] === '\\') j++;
    else if (text[j] === q) return j + 1;
    else if (q === '`' && text[j] === '$' && text[j + 1] === '{') j = skipBraces(text, j + 1) - 1;
  }
  return text.length;
}

/** Index just past the `}` that closes the `{` at `i`, skipping string literals inside. */
function skipBraces(text, i) {
  let depth = 0;
  for (let j = i; j < text.length; j++) {
    const c = text[j];
    if (c === '"' || c === "'" || c === '`') j = skipString(text, j) - 1;
    else if (c === '{') depth++;
    else if (c === '}' && --depth === 0) return j + 1;
  }
  return text.length;
}

/**
 * The props of each `<CircularProgress ...>` opening tag. Braces and quoted strings are skipped whole, so an arrow
 * function, a `>` inside a string or a `}` inside a string does not end the tag. A longer name
 * (`<CircularProgressRing`) is not this component.
 */
function openingTags(text) {
  const tags = [];
  const open = /<CircularProgress(?=[\s/>])/g;
  let m;
  while ((m = open.exec(text))) {
    let j = m.index + m[0].length;
    while (j < text.length && text[j] !== '>') {
      const c = text[j];
      if (c === '{') j = skipBraces(text, j);
      else if (c === '"' || c === "'") j = skipString(text, j);
      else j++;
    }
    tags.push(text.slice(m.index, j + 1));
    open.lastIndex = j;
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

test('the tag scanner reads multi-line tags and is not fooled by strings or longer names', () => {
  const one = (src) => openingTags(src).map((t) => t.replace(/\s+/g, ' '));
  assert.deepStrictEqual(one('<CircularProgress\n  value={a > b ? 1 : 0}\n  accessibilityLabel="x"\n/>'), ['<CircularProgress value={a > b ? 1 : 0} accessibilityLabel="x" />']);
  assert.deepStrictEqual(one('<CircularProgress testID="a > b" value={v} />'), ['<CircularProgress testID="a > b" value={v} />']);
  assert.deepStrictEqual(one("<CircularProgress value={v} accessibilityLabel={'}'} /><CircularProgress value={w} />"), ["<CircularProgress value={v} accessibilityLabel={'}'} />", '<CircularProgress value={w} />']);
  assert.deepStrictEqual(one('<CircularProgress value={v} accessibilityLabel={`${n} {`} /><CircularProgress value={w} />'), ['<CircularProgress value={v} accessibilityLabel={`${n} {`} />', '<CircularProgress value={w} />']);
  assert.deepStrictEqual(one('<CircularProgressRing value={v} />'), []);
});
