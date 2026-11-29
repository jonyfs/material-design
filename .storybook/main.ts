import type {StorybookConfig} from '@storybook/react-native-web-vite';

const config: StorybookConfig = {
  stories: ['../src/**/*.stories.@(ts|tsx)', '../docs/**/*.mdx'],
  addons: [
    '@storybook/addon-docs',
    '@storybook/addon-a11y',
    '@storybook/addon-themes',
    // Serves component docs and story tooling to AI agents at /mcp on the local dev server.
    '@storybook/addon-mcp',
  ],
  // The component manifest feeds the MCP docs toolset. It also writes /manifests/*.json into the
  // published site; those files contain component docs only.
  features: {componentsManifest: true},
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
    return config;
  },
};

export default config;
