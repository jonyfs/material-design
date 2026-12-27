// Type-level regression guard for ThemeProvider's props. Nothing here runs; `pnpm typecheck` is the test.
//
// When `variant` and `seed` were added, TypeScript inferred them as REQUIRED from the JS destructuring, which broke every
// existing `<ThemeProvider theme mode contrast>` caller. Every prop is optional, and this file is where that is enforced.
import React from 'react';
import {ThemeProvider} from './ThemeProvider';
import * as Own from '../../docs/components/ThemeProvider/ThemeProvider';
import * as Bundled from '../../docs/components';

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
/* The public declarations: `useTheme()` gives a role's `fontWeight` as a string, and an object declared outside the
   JSX widens it to one, so the prop has to take both. */
const OUTSIDE = {titleLarge: {fontFamily: 'Acme', fontWeight: '700'}};
export const OwnDeclarations = () => {
  const {typescale} = Own.useTheme();
  return (
    <Own.ThemeProvider typescale={OUTSIDE}>
      <Own.ThemeProvider typescale={{titleLarge: {...typescale.titleLarge, fontSize: 30}}}>{null}</Own.ThemeProvider>
    </Own.ThemeProvider>
  );
};
export const BundledDeclarations = () => {
  const {typescale} = Bundled.useTheme();
  return (
    <Bundled.ThemeProvider typescale={OUTSIDE}>
      <Bundled.ThemeProvider typescale={{titleLarge: {...typescale.titleLarge, fontSize: 30}}}>{null}</Bundled.ThemeProvider>
    </Bundled.ThemeProvider>
  );
};
export const BadPublicRole = () => (
  // @ts-expect-error no such type role
  <Own.ThemeProvider typescale={{titleHuge: {fontSize: 40}}}>{null}</Own.ThemeProvider>
);
export const NoChildren = () => <ThemeProvider />;
export const BadMode = () => (
  // @ts-expect-error mode is 'light' | 'dark'
  <ThemeProvider mode="sepia">{null}</ThemeProvider>
);
