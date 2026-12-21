import test from 'node:test';
import assert from 'node:assert/strict';
import {BUTTON_SIZES, SPLIT_TRAILING, iconButtonCap} from './buttonSizes.ts';
import {minTargetFor, slopBox} from '../targetSlop.ts';
import {typescale} from '../../theme/tokens.js';

/* #354 B3/B4: one size table for Button, ToggleButton and SplitButton, with labels named by type-scale role. */
test('each size names the approved type-scale role, and the font sizes did not move', () => {
  const role = (s) => BUTTON_SIZES[s].label;
  assert.deepEqual(['xs', 's', 'm', 'l', 'xl'].map(role), ['labelLarge', 'labelLarge', 'titleMedium', 'headlineSmall', 'headlineLarge']);
  assert.deepEqual(['xs', 's', 'm', 'l', 'xl'].map((s) => typescale[role(s)].fontSize), [14, 14, 16, 24, 32]);
});

test('one line of the label plus the 4dp padding fits every minimum height', () => {
  for (const [name, s] of Object.entries(BUTTON_SIZES)) assert.ok(typescale[s.label].lineHeight + 8 <= s.height, name);
});

test('every split trailing half is at least 48dp wide, the M3 icon size plus its side padding', () => {
  for (const [name, t] of Object.entries(SPLIT_TRAILING)) assert.ok(t.icon + 2 * t.paddingHorizontal >= 48, name);
});

const iconButtonSlop = (size, min) => slopBox(size, size, min, iconButtonCap(size));

/* #353 A5: what the device hitSlop was before, on every side, whatever the text size. */
const legacyDevice = (size) => Math.max(0, Math.round((48 - size) / 2));

test('the icon button slop is never smaller than the device slop it replaces', () => {
  for (const scale of [1, 1.5, 2]) {
    for (const size of [24, 28, 32, 36, 40, 44, 48, 56, 64]) {
      const s = iconButtonSlop(size, minTargetFor(scale)) ?? {top: 0, bottom: 0, left: 0, right: 0};
      for (const side of ['top', 'bottom', 'left', 'right']) assert.ok(s[side] >= legacyDevice(size), `${size}dp at ${scale}x, ${side}`);
    }
  }
});

test('the icon button target grows with the text on y and stays at 48dp or a 4dp reach on x', () => {
  assert.deepEqual(iconButtonSlop(40, 48), {top: 4, bottom: 4, left: 4, right: 4});
  assert.deepEqual(iconButtonSlop(40, 96), {top: 28, bottom: 28, left: 4, right: 4});
  assert.deepEqual(iconButtonSlop(48, 96), {top: 24, bottom: 24, left: 4, right: 4});
  assert.deepEqual(iconButtonSlop(32, 96), {top: 32, bottom: 32, left: 8, right: 8});
  assert.equal(iconButtonSlop(48, 48), undefined);
});
