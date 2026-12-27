// The cores in these folders reach consumer apps, and `vite dev` serves source files as ES modules:
// a CommonJS file there fails to load (#460). Loaded through Vite, because plain `node` would accept
// CommonJS and hide the problem. Each core keeps a default export next to the named ones.
import {test, before, after} from 'node:test';
import assert from 'node:assert/strict';
import {globSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {createServer} from 'vite';

const root = fileURLToPath(new URL('..', import.meta.url));
// calendar-ui.js is a classic script with no exports.
const cores = globSync(['src/apps/_shared/*.js', 'src/calendar/*.js'], {cwd: root})
  .map((f) => f.replaceAll('\\', '/'))
  .filter((f) => !f.endsWith('.test.js') && f !== 'src/calendar/calendar-ui.js')
  .sort();

let server;
before(async () => {
  server = await createServer({root, configFile: false, logLevel: 'silent', server: {middlewareMode: true, hmr: false, ws: false}});
});
after(() => server.close());

test('the folders hold cores to check', () => assert.ok(cores.length >= 15, cores.join(', ')));

for (const file of cores) {
  test(`${file} loads as an ES module with default and named exports`, async () => {
    const mod = await server.ssrLoadModule(`/${file}`);
    assert.equal(typeof mod.default, 'object', 'default export');
    for (const key of Object.keys(mod.default)) assert.equal(mod[key], mod.default[key], `named export ${key}`);
  });
}

// `require` does not exist in an ES module, so the engine must come in through imports.
test('src/theme/dynamic-color.js builds a scheme from a seed without require', async () => {
  const {schemeFromSeed} = await server.ssrLoadModule('/src/theme/dynamic-color.js');
  assert.match(schemeFromSeed('#6750a4').light.primary, /^#[0-9a-f]{6}$/i);
});
