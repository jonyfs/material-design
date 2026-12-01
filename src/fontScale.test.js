import test from 'node:test';
import assert from 'node:assert/strict';
import {DENSE_MAX_FONT_SCALE, denseFontScale} from './fontScale.js';

test('the dense cap never goes below the 200% that WCAG 1.4.4 requires', () => {
  assert.ok(DENSE_MAX_FONT_SCALE >= 2);
  assert.equal(denseFontScale.maxFontSizeMultiplier, DENSE_MAX_FONT_SCALE);
  assert.equal(denseFontScale.allowFontScaling, true);
});
