/* The icon font has another name on a device than on the web (see core/Icon.tsx). A Text that names the web one shows the
   word "chevron_left" on a phone and looks right in Storybook, so no story catches it: only `Icon` may name the font (#353). */
import test from 'node:test';
import assert from 'node:assert/strict';
import {globSync, readFileSync} from 'node:fs';
import path from 'node:path';
import ts from 'typescript';

const SRC = path.join(import.meta.dirname, '..');
const OWNER = 'components/core/Icon.tsx';
const FAMILY = `const f = 'Material Symbols Outlined';`;
const FONT = /Material ?Symbols ?(Outlined|Rounded|Sharp)/i;
/** The web or the device name of the font in a string, a template or JSX text. The compiler reads the source: a search for
 *  comments by hand took a slash and a star in a regex, or a URL in JSX text, for one and skipped the code after it.
 *  A name put together from pieces is not found. */
const namesIconFont = (source, file = 'source.tsx') => {
  if (!FONT.test(source)) return false; // most files, without parsing them
  const visit = (node) => (typeof node.text === 'string' && FONT.test(node.text)) || ts.forEachChild(node, visit) || false;
  /* From the children: the file itself has a `text` too, all of it. The extension tells `<T>x` from an element. */
  return ts.forEachChild(ts.createSourceFile(file, source, ts.ScriptTarget.Latest), visit) ?? false;
};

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
    /* Code that looks like the start of a comment, or like an open quote, hides nothing after it. */
    `const r = /[/*]/;\n${FAMILY}\n/* later */`,
    `const r = /[//]/; ${FAMILY}`,
    `const r = /https?:\\/\\//; ${FAMILY}`,
    `const r = /'/; ${FAMILY}`,
    `const r = /\`/; const g = \`src/**\`;\n${FAMILY}\n/* later */`,
    `<View><Text>https://m3.material.io</Text><Text style={{fontFamily: 'Material Symbols Outlined'}}>check</Text></View>`,
    `<Text>don't</Text>; const g = 'src/**';\n${FAMILY}\n/* later */`,
    `<Text>a /* b</Text>;\n${FAMILY}\n/* later */`,
    `const a = \`\${b ? \`https://x\` : ''} \${c}\`; ${FAMILY}`,
    `const a = \`\${b ? \`src/**\` : ''}\`;\n${FAMILY}\n/* later */`,
    `const a = \`\${b ? '1px Material Symbols Outlined' : ''}\`;`,
    `const a = 'it\\'s // x'; ${FAMILY}`,
    `const a = 'x\\\\'; ${FAMILY}`,
  ]) assert.equal(namesIconFont(source), true, source);
  for (const source of [
    `/** 'Material Symbols Outlined' is the web family. */ // 'MaterialSymbolsOutlined'`,
    `const a = 1; // "Material Symbols Outlined"`,
    `const r = /'/; // it's not Material Symbols Outlined`,
    `<View>{/* 'Material Symbols Outlined' */}</View>`,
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
  const raw = files.filter((f) => f !== OWNER && namesIconFont(readFileSync(path.join(SRC, f), 'utf8'), f));
  assert.deepEqual(raw, [], 'draw these glyphs with <Icon name="..." />');
});
