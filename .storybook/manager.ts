import {addons} from 'storybook/manager-api';
import {create} from 'storybook/theming';
import {defaultConfig, type TagBadgeParameters} from 'storybook-addon-tag-badges/manager-helpers';

// Colours are the baseline M3 roles from tokens.css (light and dark). Fonts stay on the system
// stack: Google Sans is never committed and the manager does not load Roboto.
const dark = typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-color-scheme: dark)').matches;

const common = {
  brandTitle: 'Material Design 3 Expressive',
  brandUrl: 'https://jonyfs.github.io/material-design/',
  brandTarget: '_self',
  fontBase: 'Roboto, system-ui, -apple-system, "Segoe UI", sans-serif',
  fontCode: 'ui-monospace, SFMono-Regular, Menlo, monospace',
  appBorderRadius: 12,
  inputBorderRadius: 12,
} as const;

const light = create({
  base: 'light',
  ...common,
  colorPrimary: '#6750a4', // primary
  colorSecondary: '#6750a4',
  appBg: '#f7f2fa', // surface-container-low
  appContentBg: '#fef7ff', // surface
  appPreviewBg: '#fef7ff',
  appBorderColor: '#cac4d0', // outline-variant
  textColor: '#1d1b20', // on-surface
  textInverseColor: '#fef7ff',
  textMutedColor: '#49454f', // on-surface-variant
  barBg: '#fef7ff',
  barTextColor: '#49454f',
  barSelectedColor: '#6750a4',
  barHoverColor: '#6750a4',
  inputBg: '#fef7ff',
  inputBorder: '#79747e', // outline
  inputTextColor: '#1d1b20',
});

const night = create({
  base: 'dark',
  ...common,
  colorPrimary: '#d0bcff',
  colorSecondary: '#d0bcff',
  appBg: '#1d1b20', // surface-container-low
  appContentBg: '#141218', // surface
  appPreviewBg: '#141218',
  appBorderColor: '#49454f', // outline-variant
  textColor: '#e6e0e9', // on-surface
  textInverseColor: '#141218',
  textMutedColor: '#cac4d0',
  barBg: '#141218',
  barTextColor: '#cac4d0',
  barSelectedColor: '#d0bcff',
  barHoverColor: '#d0bcff',
  inputBg: '#141218',
  inputBorder: '#938f99', // outline
  inputTextColor: '#e6e0e9',
});

addons.setConfig({
  theme: dark ? night : light,
  sidebar: {showRoots: true},
  // Our own wording first (the first match wins), then the addon defaults for the remaining tags.
  tagBadges: [
    {
      tags: 'new',
      badge: {text: 'New', style: {backgroundColor: '#6750a4', color: '#ffffff'}, tooltip: 'Added recently'},
    },
    {
      tags: ['experimental', 'beta', 'alpha'],
      badge: {text: 'Experimental', style: {backgroundColor: '#7d5260', color: '#ffffff'}, tooltip: 'The API can still change'},
    },
    {
      tags: 'deprecated',
      badge: {text: 'Deprecated', style: {backgroundColor: '#b3261e', color: '#ffffff'}, tooltip: 'Avoid in new code'},
    },
    ...defaultConfig,
  ] satisfies TagBadgeParameters,
});
