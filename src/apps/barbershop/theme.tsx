import React from 'react';
import {View} from '../../rn';
import {ThemeProvider} from '../../theme/ThemeProvider';
import {ThemeContext, useTheme} from '../../theme/ThemeContext';
import {identityOf, type Identity} from './identity';

const IdentityCtx = React.createContext<Identity | null>(null);
/** The identity (shape language, type, hero, motion) of the tenant above. Throws outside a tenant. */
export function useIdentity(): Identity {
  const v = React.useContext(IdentityCtx);
  if (!v) throw new Error('useIdentity needs a TenantTheme above it');
  return v;
}
/** Same, but `null` outside a tenant (the persona gate). */
export function useOptionalIdentity(): Identity | null { return React.useContext(IdentityCtx); }

/**
 * Re-skins everything below to one tenant.
 *
 * 1. A nested ThemeProvider with the tenant seed and variant. It takes `mode` and `contrast` from the OUTER theme
 *    (the Storybook toolbar), otherwise the nested provider would fall back to the OS and lose dark mode and high
 *    contrast. The engine of the variants is already loaded by `loadTenant`, so the provider paints the tenant scheme
 *    on its first frame instead of flashing the default scheme.
 * 2. ThemeProvider has no per-tenant shape or type prop, so a ThemeContext value on top of it swaps `shape` and
 *    `typescale` (the documented one-brand path in ThemeContext.jsx). Every library component below reads them.
 *
 * The provider writes the `--md-sys-color-*` variables on a `display: contents` element, so the focus ring colour and
 * the story tests read the tenant colour from the cascade.
 */
export function TenantTheme({slug, children}: {slug: string; children: React.ReactNode}) {
  const outer = useTheme();
  const id = identityOf(slug);
  return (
    <ThemeProvider theme={id.themeSlug ?? undefined} seed={id.themeSlug ? undefined : id.seed} variant={id.variant} mode={outer.mode} contrast={outer.contrastLevel}>
      <ShapeAndType id={id}>{children}</ShapeAndType>
    </ThemeProvider>
  );
}

type Theme = ReturnType<typeof useTheme>;
/** ThemeContext is `createContext(null)` in JS, so TypeScript types its value as null; the value it carries is a Theme. */
const ThemeValue = (ThemeContext as React.Context<Theme | null>).Provider;

function ShapeAndType({id, children}: {id: Identity; children: React.ReactNode}) {
  const theme = useTheme();
  const value = React.useMemo(() => ({...theme, shape: id.shape, typescale: {...theme.typescale, ...id.typescale}}), [theme, id]);
  return (
    <IdentityCtx.Provider value={id}>
      <ThemeValue value={value}>
        <View testID="tenant-root" accessibilityLabel={undefined} style={{flex: 1, minHeight: 0}} {...({dataSet: {tenant: id.slug}} as object)}>{children}</View>
      </ThemeValue>
    </IdentityCtx.Provider>
  );
}
