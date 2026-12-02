const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');

/** Every source file of the Barber Suite UI (screens, stories, helpers) is ASCII: no accented letters, dashes or quotes. */
const walk = (dir) => fs.readdirSync(dir, {withFileTypes: true}).flatMap((e) => (e.isDirectory() ? walk(path.join(dir, e.name)) : [path.join(dir, e.name)]));

test('the UI files contain only ASCII characters', () => {
  const files = walk(__dirname).filter((f) => /\.(tsx?|js)$/.test(f));
  assert.ok(files.length > 10);
  for (const f of files) {
    const text = fs.readFileSync(f, 'utf8');
    const bad = [...text].filter((c) => c.charCodeAt(0) > 127);
    assert.deepStrictEqual(bad, [], `${path.relative(__dirname, f)} has non-ASCII characters`);
  }
});

test('no screen imports react-native directly (platform primitives come from src/rn, src/svg, src/blur)', () => {
  const files = walk(__dirname).filter((f) => /\.tsx?$/.test(f) && !/\.stories\.tsx$/.test(f));
  for (const f of files) {
    const text = fs.readFileSync(f, 'utf8');
    assert.ok(!/from ['"]react-native(-svg)?['"]/.test(text), `${path.relative(__dirname, f)} imports react-native directly`);
  }
});
