import {readFileSync} from 'node:fs';
import {defineConfig} from 'vitest/config';
import {storybookTest} from '@storybook/addon-vitest/vitest-plugin';
import {playwright} from '@vitest/browser-playwright';
import type {BrowserCommandContext} from 'vitest/node';

// Vendored material-color-utilities files end with `//# sourceMappingURL=x.js.map` but ship without the
// maps, so Vite logs one stack trace per file. Serve them without that comment; the files stay untouched.
const dropVendorSourceMapComment = {
  name: 'drop-vendor-sourcemap-comment',
  enforce: 'pre' as const,
  load(id: string) {
    if (!id.includes('/src/theme/vendor/') || !id.endsWith('.js')) return null;
    return readFileSync(id, 'utf8').replace(/^\/\/# sourceMappingURL=.*$/m, '');
  },
};

// A CSS media query cannot be faked from the page, so a story asks Playwright to emulate the preference.
const emulateReducedMotion = async ({page}: BrowserCommandContext, reducedMotion: 'reduce' | 'no-preference' | null) => {
  await page.emulateMedia({reducedMotion});
};

// Runs every story as a test in headless Chromium: `pnpm test-storybook`. See docs/testing.md.
export default defineConfig({
  test: {
    // `pnpm test-storybook:coverage`. V8 coverage of the library source while the stories run in Chromium.
    // No threshold yet: the baseline is reported in the pull request and a floor is set from it later.
    coverage: {
      provider: 'v8',
      include: ['src/**/*.{ts,tsx,js,jsx}'],
      exclude: ['src/**/*.stories.*', 'src/**/*.test.*', 'src/**/*.d.ts', 'src/theme/vendor/**', 'src/testing/**'],
      reporter: ['text-summary', 'json-summary', 'html'],
      reportsDirectory: 'coverage',
    },
    projects: [
      {
        extends: true,
        plugins: [dropVendorSourceMapComment, storybookTest({configDir: `${import.meta.dirname}/.storybook`})],
        test: {
          name: 'storybook',
          browser: {
            enabled: true,
            headless: true,
            provider: playwright({}),
            instances: [{browser: 'chromium'}],
            commands: {emulateReducedMotion},
          },
        },
      },
    ],
  },
});
