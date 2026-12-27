import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import tokens from './tokens.js';
import {BRAND_ROLES, withBrandTypescale} from './typeface.js';

const themeWith = (typeface, typescale = tokens.typescale) => ({typescale, typeface: {...tokens.typeface, ...typeface}});

test('the brand roles are exactly the classes tokens.css puts on --font-brand', () => {
  const css = readFileSync(fileURLToPath(new URL('../../tokens.css', import.meta.url)), 'utf8');
  const fromCss = [...css.matchAll(/^\.([a-z-]+) \{ font-family: var\(--font-brand\)/gm)]
    .map((m) => m[1].replace(/-([a-z])/g, (_, c) => c.toUpperCase()));
  assert.deepEqual([...BRAND_ROLES].sort(), fromCss.sort());
});

test('under the shipped brand the theme comes back untouched, even with a custom plain', () => {
  for (const theme of [themeWith({}), themeWith({plain: 'Acme Sans'}), {typescale: tokens.typescale}]) {
    assert.equal(withBrandTypescale(theme), theme);
  }
});

test('a custom brand goes on the brand roles only, without touching the tokens', () => {
  const out = withBrandTypescale(themeWith({brand: 'Acme-Display'}));
  for (const [role, style] of Object.entries(out.typescale)) {
    assert.equal(style.fontFamily, BRAND_ROLES.includes(role) ? 'Acme-Display' : undefined, role);
  }
  assert.equal(out.typescale.headlineSmall.fontSize, 24);
  assert.equal('fontFamily' in tokens.typescale.headlineSmall, false);
});

test('the same theme gives the same object, and applying it twice changes nothing', () => {
  const theme = themeWith({brand: 'Acme-Display'});
  const out = withBrandTypescale(theme);
  assert.equal(withBrandTypescale(theme), out);
  assert.equal(withBrandTypescale(out), out);
});

test('a nested override replaces the parent brand, and the shipped brand clears it', () => {
  const parent = withBrandTypescale(themeWith({brand: 'Acme-Display'}));
  const child = withBrandTypescale({...parent, typeface: {...parent.typeface, brand: 'Other-Display'}});
  assert.equal(child.typescale.titleLarge.fontFamily, 'Other-Display');
  const reset = withBrandTypescale({...parent, typeface: tokens.typeface});
  assert.equal(reset.typescale.titleLarge, tokens.typescale.titleLarge);
});

test('a fontFamily the consumer wrote in their typescale wins', () => {
  const typescale = {...tokens.typescale, titleLarge: {fontSize: 22, fontFamily: 'Mine'}};
  assert.equal(withBrandTypescale(themeWith({brand: 'Acme-Display'}, typescale)).typescale.titleLarge.fontFamily, 'Mine');
});

test('two spreads of one theme share a typescale, so an inline override does not change it on every render', () => {
  const base = withBrandTypescale(themeWith({brand: 'Acme-Display'}));
  for (const brand of ['Other-Display', tokens.typeface.brand]) {
    const spread = () => withBrandTypescale({...base, typeface: {...base.typeface, brand}}).typescale;
    assert.equal(spread(), spread(), brand);
  }
});

const shipped = (theme) => withBrandTypescale({...theme, typeface: tokens.typeface});
const swapped = (theme) => withBrandTypescale({...theme, typeface: {...theme.typeface, brand: 'Other-Display'}});
const withTitle = (theme, titleLarge) => ({...theme, typescale: {...theme.typescale, titleLarge}});
const parentTheme = () => withBrandTypescale(themeWith({brand: 'Acme-Display'}));

test('a copy of a branded style does not keep the parent face under a nested reset or swap', () => {
  const parent = parentTheme();
  const copy = withTitle(parent, {...parent.typescale.titleLarge, fontSize: 30});
  const reset = shipped(copy).typescale.titleLarge;
  assert.equal('fontFamily' in reset, false);
  assert.equal(reset.fontSize, 30);
  assert.deepEqual(swapped(copy).typescale.titleLarge.fontFamily, 'Other-Display');
});

test('a copy made of a swapped copy is still recognised', () => {
  const parent = parentTheme();
  const child = swapped(withTitle(parent, {...parent.typescale.titleLarge, fontSize: 30}));
  const grandchild = shipped(withTitle(child, {...child.typescale.titleLarge, lineHeight: 40}));
  assert.equal('fontFamily' in grandchild.typescale.titleLarge, false);
  assert.equal(grandchild.typescale.titleLarge.lineHeight, 40);
});

test('a fontFamily written over a copy of a branded style wins', () => {
  const parent = parentTheme();
  const copy = withTitle(parent, {...parent.typescale.titleLarge, fontFamily: 'Mine'});
  assert.equal(shipped(copy).typescale.titleLarge.fontFamily, 'Mine');
  assert.equal(swapped(copy).typescale.titleLarge.fontFamily, 'Mine');
});

test('the same copied style gives the same result in two typescales', () => {
  const parent = parentTheme();
  const titleLarge = {...parent.typescale.titleLarge, fontSize: 30};
  for (const apply of [shipped, swapped]) {
    assert.equal(apply(withTitle(parent, titleLarge)).typescale.titleLarge, apply(withTitle(parent, titleLarge)).typescale.titleLarge);
  }
});
