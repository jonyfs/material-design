import {createLogger} from 'vite';
import {defineConfig} from 'vitest/config';
import {storybookTest} from '@storybook/addon-vitest/vitest-plugin';
import {playwright} from '@vitest/browser-playwright';

// Vendored material-color-utilities files end with `//# sourceMappingURL=x.js.map` but ship without
// the maps. Vite logs one stack trace per file about it. Keep the files untouched and drop only that message.
const logger = createLogger();
const error = logger.error.bind(logger);
logger.error = (msg, options) => {
  if (msg.includes('Failed to load source map') && msg.includes('/vendor/')) return;
  error(msg, options);
};

// Runs every story as a test in headless Chromium: `pnpm test-storybook`. See docs/testing.md.
export default defineConfig({
  customLogger: logger,
  test: {
    projects: [
      {
        extends: true,
        plugins: [storybookTest({configDir: `${import.meta.dirname}/.storybook`})],
        test: {
          name: 'storybook',
          browser: {
            enabled: true,
            headless: true,
            provider: playwright({}),
            instances: [{browser: 'chromium'}],
          },
        },
      },
    ],
  },
});
