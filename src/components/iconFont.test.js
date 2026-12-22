/* The icon font has another name on a device than on the web (see core/Icon.tsx). A Text that names the web one shows the
   word "chevron_left" on a phone and looks right in Storybook, so no story catches it: only `Icon` may name the font (#353). */
const test = require('node:test');
const assert = require('node:assert/strict');
const {globSync, readFileSync} = require('node:fs');
const path = require('node:path');

const SRC = path.join(__dirname, '..');
const OWNER = 'components/core/Icon.tsx';
/** A string that starts with the font's name, quoted again inside it or not. Comments may talk about the font. */
const namesIconFont = (source) => /['"`]\s*['"]?Material Symbols/.test(source.replace(/\/\*[\s\S]*?\*\/|(^|\s)\/\/.*$/gm, ''));

test('the check finds the font by name, directly or through a constant, and not in a comment', () => {
  assert.equal(namesIconFont(`<Text style={{fontFamily: 'Material Symbols Outlined', fontSize: 24}}>check</Text>`), true);
  assert.equal(namesIconFont('const FAMILY = "Material Symbols Rounded";'), true);
  assert.equal(namesIconFont(`fontFamily: "'Material Symbols Outlined', sans-serif"`), true);
  assert.equal(namesIconFont(`/** 'Material Symbols Outlined' is the web family. */ // 'Material Symbols'`), false);
  assert.equal(namesIconFont(`<Icon name="check" size={24} />`), false);
});

test('only Icon names the icon font', () => {
  const files = globSync('{components,apps,screens}/**/*.{ts,tsx,js,jsx}', {cwd: SRC})
    .map((f) => f.replaceAll('\\', '/'))
    .filter((f) => !/\.(stories|test)\./.test(f));
  assert.ok(files.includes(OWNER) && files.length > 100, 'the source files were found');
  assert.ok(namesIconFont(readFileSync(path.join(SRC, OWNER), 'utf8')), `${OWNER} names the font`);
  const raw = files.filter((f) => f !== OWNER && namesIconFont(readFileSync(path.join(SRC, f), 'utf8')));
  assert.deepEqual(raw, [], 'draw these glyphs with <Icon name="..." />');
});
