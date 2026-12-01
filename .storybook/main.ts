import type {StorybookConfig} from '@storybook/react-native-web-vite';

const config: StorybookConfig = {
  stories: ['../src/**/*.stories.@(ts|tsx)', '../docs/**/*.mdx'],
  addons: [
    '@storybook/addon-docs',
    '@storybook/addon-a11y',
    // Serves component docs and story tooling to AI agents at /mcp on the local dev server.
    '@storybook/addon-mcp',
    '@storybook/addon-vitest',
    // Sidebar and toolbar badges from story tags (new, experimental, deprecated...). Config lives in manager.ts.
    'storybook-addon-tag-badges',
  ],
  // The component manifest feeds the MCP docs toolset. It also writes /manifests/*.json into the
  // published site; those files contain component docs only.
  features: {componentsManifest: true},
  // PWA files (sw.js, manifest, icons, offline page) are copied to the root of the build. See docs/pwa.md.
  staticDirs: ['./public'],
  // The service worker is registered by production builds only, so dev caching can never bite.
  managerHead: (head, {configType}) =>
    configType === 'PRODUCTION' ? `${head}\n<meta name="pwa-sw" content="register">` : head,
  typescript: {reactDocgen: 'react-docgen-typescript'},
  framework: {name: '@storybook/react-native-web-vite', options: {}},
  viteFinal: async (config) => {
    // GitHub Pages serves the site under /<repo>/, so CI sets STORYBOOK_BASE=/material-design/.
    config.base = process.env.STORYBOOK_BASE ?? '/';
    // react-native-svg imports the React Native asset registry, which react-native-web does not
    // ship under that name. Point it at react-native-web's own implementation.
    config.resolve = config.resolve ?? {};
    const alias = config.resolve.alias;
    const extra = {
      '@react-native/assets-registry/registry': 'react-native-web/dist/modules/AssetRegistry/index.js',
    };
    config.resolve.alias = Array.isArray(alias)
      ? [...alias, ...Object.entries(extra).map(([find, replacement]) => ({find, replacement}))]
      : {...(alias ?? {}), ...extra};
    // react-native-svg's web shapes (web/WebShape -> lib/SvgTouchableMixin) keep an Android-only
    // `require('../fabric/NativeSvgSoundModule')`, which imports `TurboModuleRegistry` from
    // react-native. react-native-web has no such export. vite-plugin-rnw already sets
    // `shimMissingExports` for `build` (that is why build-storybook works), but not for the dev
    // dependency optimizer, so `storybook dev` failed with MISSING_EXPORT. Give the optimizer the
    // same setting; the branch never runs on web.
    config.optimizeDeps = config.optimizeDeps ?? {};
    config.optimizeDeps.rolldownOptions = {
      ...(config.optimizeDeps.rolldownOptions ?? {}),
      shimMissingExports: true,
    };
    return config;
  },
};

export default config;
