/* The icon font has another name on a device than on the web (see core/Icon.tsx). A Text that names the web one shows the
   word "chevron_left" on a phone and looks right in Storybook, so no story catches it: only `Icon` may name the font (#353). */
import test from 'node:test';
import assert from 'node:assert/strict';
import {globSync, readFileSync} from 'node:fs';
import path from 'node:path';

const SRC = path.join(import.meta.dirname, '..');
const OWNER = 'components/core/Icon.tsx';
/** Strings are matched first, so that a `//` or `/*` inside one does not start a comment. */
const STRING_OR_COMMENT = /("(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'|`(?:\\.|[^`\\])*`)|\/\*[\s\S]*?\*\/|\/\/.*/g;
/** The web or the device name of the font, anywhere outside a comment. A name put together from pieces is not found. */
const namesIconFont = (source) =>
  /Material ?Symbols ?(Outlined|Rounded|Sharp)/i.test(source.replace(STRING_OR_COMMENT, (_, string) => string ?? ' '));

test('the check finds both names of the font, however it is quoted, and not in a comment', () => {
  for (const source of [
    `<Text style={{fontFamily: 'Material Symbols Outlined', fontSize: 24}}>check</Text>`,
    'export const FAMILY = "Material Symbols Rounded";',
    `const FAMILY = 'MaterialSymbolsOutlined';`,
    'const FAMILY = `Material Symbols Outlined`;',
    'const font = `${size}px "Material Symbols Outlined"`;',
    `fontFamily: "'Material Symbols Outlined', sans-serif"`,
    `fontFamily: 'Roboto, Material Symbols Outlined'`,
    `const family = Platform.select({web: 'Roboto', default: 'MaterialSymbolsSharp'});`,
    `const glob = 'src/**'; const f = 'MaterialSymbolsOutlined'; /* the font */`,
    `const url = 'a // b', f = 'Material Symbols Outlined';`,
    `<Text>don't</Text>; const f = 'Material Symbols Outlined';`,
  ]) assert.equal(namesIconFont(source), true, source);
  for (const source of [
    `/** 'Material Symbols Outlined' is the web family. */ // 'MaterialSymbolsOutlined'`,
    `const a = 1; // "Material Symbols Outlined"`,
    `<Icon name="check" size={24} />`,
    `<Text>Icons come from Material Symbols.</Text>`,
  ]) assert.equal(namesIconFont(source), false, source);
});

test('only Icon names the icon font', () => {
  /* All of src, so a constant cannot hide in theme/ either. calendar/ is the web calendar: its style sheet names the font. */
  const files = globSync('**/*.{ts,tsx,js,jsx}', {cwd: SRC})
    .map((f) => f.replaceAll('\\', '/'))
    .filter((f) => !f.startsWith('calendar/') && !/\.(stories|test)\./.test(f));
  assert.ok(files.includes(OWNER) && files.length > 100, 'the source files were found');
  assert.ok(namesIconFont(readFileSync(path.join(SRC, OWNER), 'utf8')), `${OWNER} names the font`);
  const raw = files.filter((f) => f !== OWNER && namesIconFont(readFileSync(path.join(SRC, f), 'utf8')));
  assert.deepEqual(raw, [], 'draw these glyphs with <Icon name="..." />');
});
