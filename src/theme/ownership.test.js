// @ts-check
// Pins the contract in docs/adr/0001-scheme-and-typeface-ownership.md: the library owns the colour schemes
// and the type-face names, and a consumer overrides them through ThemeProvider, not by editing the seam.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {catalogueSlugs, loadScheme, loadBaseline} from './catalogue-node.js';
import {typeface} from './tokens.js';

const src = (/** @type {string} */ rel) => readFileSync(fileURLToPath(new URL(rel, import.meta.url)), 'utf8');
const HEX = /^#[0-9a-f]{6}$/i;

test('every catalogue scheme carries the full role set, in both modes, as hex', async () => {
  // The roles every scheme must carry. Some older schemes omit background/onBackground, the "fixed" roles and
  // the status roles; those are filled in by resolve.js (status) or are baseline-only, and are not pinned here.
  const required = [
    'primary', 'onPrimary', 'primaryContainer', 'onPrimaryContainer', 'secondary', 'onSecondary', 'secondaryContainer',
    'onSecondaryContainer', 'tertiary', 'onTertiary', 'tertiaryContainer', 'onTertiaryContainer', 'error', 'onError',
    'errorContainer', 'onErrorContainer', 'surface', 'onSurface', 'surfaceVariant', 'onSurfaceVariant', 'surfaceDim',
    'surfaceBright', 'surfaceContainerLowest', 'surfaceContainerLow', 'surfaceContainer', 'surfaceContainerHigh',
    'surfaceContainerHighest', 'outline', 'outlineVariant', 'inverseSurface', 'inverseOnSurface', 'inversePrimary',
    'shadow', 'scrim',
  ];
  const baseline = await loadBaseline();
  for (const role of required) assert.ok(role in baseline.light, `baseline lacks ${role}`);
  const slugs = catalogueSlugs();
  assert.ok(slugs.length >= 100, `catalogue shrank to ${slugs.length} schemes`);
  for (const slug of slugs) {
    const scheme = await loadScheme(slug);
    for (const mode of /** @type {const} */ (['light', 'dark'])) {
      const roles = scheme[mode];
      assert.ok(roles, `${slug} has no ${mode} mode`);
      for (const role of required) assert.ok(role in roles, `${slug}/${mode} lacks ${role}`);
      for (const [role, value] of Object.entries(roles)) assert.match(value, HEX, `${slug}/${mode}/${role}`);
    }
  }
});

test('a hand-built scheme is an extension point: ThemeProvider accepts {light, dark} through the `scheme` prop', () => {
  const provider = src('./ThemeProvider.jsx');
  assert.match(provider, /export function ThemeProvider\(\{theme, scheme, mode, contrast, variant, seed, children\}\)/);
  assert.match(provider, /scheme\s*\?\s*scheme\[resolved\]/);
});

test('the type-face contract is a name map from tokens, delivered to components through useTheme()', () => {
  assert.deepEqual(Object.keys(typeface).sort(), ['brand', 'mono', 'plain', 'variable']);
  for (const name of Object.values(typeface)) assert.match(name, /^[A-Za-z0-9]+-[A-Za-z]+$/, 'a PostScript name');
  assert.match(src('./ThemeProvider.jsx'), /\.\.\.tokens,/, 'the resolved theme spreads tokens, which carries typeface');
  assert.match(src('./ThemeContext.jsx'), /typeface/);
});

test('the rn seam injects no font and stays a pure re-export, so there is nothing to double-apply or to fight', () => {
  const rn = src('../rn.ts');
  assert.doesNotMatch(rn, /fontFamily|typeface|font-face|document\./i);
  assert.match(rn, /export \* from 'react-native'/);
});
