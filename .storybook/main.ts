import type {StorybookConfig} from '@storybook/react-native-web-vite';

const config: StorybookConfig = {
  stories: ['../src/**/*.stories.@(ts|tsx)', '../docs/**/*.mdx'],
  addons: ['@storybook/addon-docs', '@storybook/addon-a11y', '@storybook/addon-themes'],
  framework: {name: '@storybook/react-native-web-vite', options: {}},
  viteFinal: async (config) => {
    // GitHub Pages serves the site under /<repo>/, so CI sets STORYBOOK_BASE=/material-design/.
    config.base = process.env.STORYBOOK_BASE ?? '/';
    return config;
  },
};

export default config;
