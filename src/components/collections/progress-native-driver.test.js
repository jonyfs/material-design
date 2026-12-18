import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

/* #212: the indeterminate loops animate only transforms (translateX, rotate), which the native driver runs off the
   JS thread, but they asked for the JS driver, so a busy JS thread dropped frames in the indicator. They use the
   native driver on device, and the JS driver on web, where there is no native driver (as Accordion does). */
for (const name of ['LinearProgress', 'CircularProgress']) {
  const src = readFileSync(new URL(`./${name}.tsx`, import.meta.url), 'utf8');
  test(`${name} runs its loop on the native driver on device`, () => {
    assert.doesNotMatch(src, /Animated\.loop\(Animated\.timing\([^)]*useNativeDriver: false/);
    assert.match(src, /Animated\.loop\(Animated\.timing\([^)]*useNativeDriver: Platform\.OS !== 'web'/);
  });
}
