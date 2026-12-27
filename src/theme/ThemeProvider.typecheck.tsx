// Type-level regression guard for ThemeProvider's props. Nothing here runs; `pnpm typecheck` is the test.
//
// When `variant` and `seed` were added, TypeScript inferred them as REQUIRED from the JS destructuring, which broke every
// existing `<ThemeProvider theme mode contrast>` caller. Every prop is optional, and this file is where that is enforced.
import React from 'react';
import {ThemeProvider} from './ThemeProvider';

export const NoProps = () => <ThemeProvider>{null}</ThemeProvider>;
export const ThemeOnly = () => <ThemeProvider theme="iris">{null}</ThemeProvider>;
export const OldCallerShape = (p: {mode: any; contrast: any}) => (
  <ThemeProvider theme="iris" scheme={undefined} mode={p.mode} contrast={p.contrast}>
    {null}
  </ThemeProvider>
);
export const WithVariant = () => (
  <ThemeProvider theme="iris" variant="vibrant" seed="#ff5722" mode="dark" contrast="high">
    {null}
  </ThemeProvider>
);
export const Overrides = () => (
  <ThemeProvider shape={{medium: 4}} typescale={{titleLarge: {fontFamily: 'Acme', fontWeight: '700'}}}>
    {null}
  </ThemeProvider>
);
export const BadShape = () => (
  // @ts-expect-error no such shape step
  <ThemeProvider shape={{huge: 4}}>{null}</ThemeProvider>
);
export const BadRole = () => (
  // @ts-expect-error no such type role
  <ThemeProvider typescale={{titleHuge: {fontSize: 40}}}>{null}</ThemeProvider>
);
export const NoChildren = () => <ThemeProvider />;
export const BadMode = () => (
  // @ts-expect-error mode is 'light' | 'dark'
  <ThemeProvider mode="sepia">{null}</ThemeProvider>
);
