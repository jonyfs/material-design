/**
 * Platform colour schemes (ADR 0001, issue #92): one scheme per platform accent, owned by the library.
 *
 * `ios` (system blue), `android` (Android green) and `windows` (Windows accent blue) are tonal-spot schemes
 * generated once from those seeds with `tokens/_hct.js` `buildScheme`, then written out as plain hex so a
 * consumer carries no engine to use them. Each is `{light, dark}`, the same shape as a catalogue scheme, plus
 * `background`/`onBackground`. The status roles are added at resolution time, like for any scheme.
 *
 * They are deliberately NOT in `schemes/` or `theme-schemes.js`: that directory is the generated catalogue
 * pinned by golden digests. Use them through the hand-built path:
 *
 *   <ThemeProvider scheme={platformSchemes.ios} />
 *
 * High contrast is not a second file: `contrast="medium" | "high"` derives it at runtime, so a platform scheme
 * gets it for free. `platform-schemes.test.js` asserts WCAG AA for every foreground/background pair, in both
 * modes, at every contrast level.
 */

/** @typedef {Record<string, string>} Roles */
/** @typedef {{light: Roles, dark: Roles}} PlatformScheme */

/** @type {Record<string, PlatformScheme>} */
export const platformSchemes = {
  ios: {
    light: {"primary":"#0060ab","onPrimary":"#ffffff","primaryContainer":"#d6e3ff","onPrimaryContainer":"#001b3d","secondary":"#565e72","onSecondary":"#ffffff","secondaryContainer":"#d8e3fb","onSecondaryContainer":"#151b2b","tertiary":"#705574","onTertiary":"#ffffff","tertiaryContainer":"#fad8fe","onTertiaryContainer":"#29132e","error":"#bb1727","onError":"#ffffff","errorContainer":"#ffdad5","onErrorContainer":"#3e0500","surface":"#f7f9fe","onSurface":"#1b1b1f","surfaceDim":"#d8dade","surfaceBright":"#f7f9fe","surfaceContainerLowest":"#ffffff","surfaceContainerLow":"#f2f3f8","surfaceContainer":"#eceef2","surfaceContainerHigh":"#e6e8ed","surfaceContainerHighest":"#e1e2e7","surfaceVariant":"#dee2ed","onSurfaceVariant":"#44474f","outline":"#737780","outlineVariant":"#c3c6d0","inverseSurface":"#2f3034","inverseOnSurface":"#eff1f6","inversePrimary":"#abc7ff","scrim":"#000000","shadow":"#000000","background":"#f7f9fe","onBackground":"#1b1b1f"},
    dark: {"primary":"#abc7ff","onPrimary":"#00315f","primaryContainer":"#004785","onPrimaryContainer":"#d6e3ff","secondary":"#bdc6de","onSecondary":"#293042","secondaryContainer":"#3f4759","onSecondaryContainer":"#d8e3fb","tertiary":"#ddbce1","onTertiary":"#3f2844","tertiaryContainer":"#573e5b","onTertiaryContainer":"#fad8fe","error":"#ffb4ac","onError":"#68000d","errorContainer":"#930019","onErrorContainer":"#ffdad5","surface":"#131316","onSurface":"#e1e2e7","surfaceDim":"#131316","surfaceBright":"#38393d","surfaceContainerLowest":"#0d0e11","surfaceContainerLow":"#1b1b1f","surfaceContainer":"#1f1f23","surfaceContainerHigh":"#292a2e","surfaceContainerHighest":"#333539","surfaceVariant":"#44474f","onSurfaceVariant":"#c3c6d0","outline":"#8d919b","outlineVariant":"#44474f","inverseSurface":"#e1e2e7","inverseOnSurface":"#2f3034","inversePrimary":"#0060ab","scrim":"#000000","shadow":"#000000","background":"#131316","onBackground":"#e1e2e7"},
  },
  android: {
    light: {"primary":"#006d39","onPrimary":"#ffffff","primaryContainer":"#6dfe9e","onPrimaryContainer":"#00210d","secondary":"#4e6353","onSecondary":"#ffffff","secondaryContainer":"#cfe9d4","onSecondaryContainer":"#0b1f13","tertiary":"#386570","onTertiary":"#ffffff","tertiaryContainer":"#baeaf8","onTertiaryContainer":"#001f25","error":"#bb1727","onError":"#ffffff","errorContainer":"#ffdad5","onErrorContainer":"#3e0500","surface":"#f6fbf6","onSurface":"#191c1a","surfaceDim":"#d6dbd7","surfaceBright":"#f6fbf6","surfaceContainerLowest":"#ffffff","surfaceContainerLow":"#eff5f1","surfaceContainer":"#eaefeb","surfaceContainerHigh":"#e4e9e5","surfaceContainerHighest":"#dfe4e0","surfaceVariant":"#dae6dc","onSurfaceVariant":"#404943","outline":"#707972","outlineVariant":"#bdc9c0","inverseSurface":"#2d312e","inverseOnSurface":"#edf2ee","inversePrimary":"#4be084","scrim":"#000000","shadow":"#000000","background":"#f6fbf6","onBackground":"#191c1a"},
    dark: {"primary":"#4be084","onPrimary":"#00391b","primaryContainer":"#00522a","onPrimaryContainer":"#6dfe9e","secondary":"#b4cdba","onSecondary":"#223527","secondaryContainer":"#374b3d","onSecondaryContainer":"#cfe9d4","tertiary":"#a0cedb","onTertiary":"#00363f","tertiaryContainer":"#1f4d57","onTertiaryContainer":"#baeaf8","error":"#ffb4ac","onError":"#68000d","errorContainer":"#930019","onErrorContainer":"#ffdad5","surface":"#101411","onSurface":"#dfe4e0","surfaceDim":"#101411","surfaceBright":"#373a37","surfaceContainerLowest":"#0b0f0d","surfaceContainerLow":"#191c1a","surfaceContainer":"#1d201e","surfaceContainerHigh":"#282b28","surfaceContainerHighest":"#323633","surfaceVariant":"#404943","onSurfaceVariant":"#bdc9c0","outline":"#88938b","outlineVariant":"#404943","inverseSurface":"#dfe4e0","inverseOnSurface":"#2d312e","inversePrimary":"#006d39","scrim":"#000000","shadow":"#000000","background":"#101411","onBackground":"#dfe4e0"},
  },
  windows: {
    light: {"primary":"#0062a0","onPrimary":"#ffffff","primaryContainer":"#d2e4ff","onPrimaryContainer":"#001c38","secondary":"#535f71","onSecondary":"#ffffff","secondaryContainer":"#d5e4f9","onSecondaryContainer":"#121c2b","tertiary":"#6c5777","onTertiary":"#ffffff","tertiaryContainer":"#f3daff","onTertiaryContainer":"#261430","error":"#bb1727","onError":"#ffffff","errorContainer":"#ffdad5","onErrorContainer":"#3e0500","surface":"#f7f9fd","onSurface":"#1a1b1f","surfaceDim":"#d8dadf","surfaceBright":"#f7f9fd","surfaceContainerLowest":"#ffffff","surfaceContainerLow":"#f1f4f8","surfaceContainer":"#eceef2","surfaceContainerHigh":"#e6e8ec","surfaceContainerHighest":"#e0e3e6","surfaceVariant":"#dde3ec","onSurfaceVariant":"#43474f","outline":"#72777f","outlineVariant":"#c1c7d1","inverseSurface":"#2f3034","inverseOnSurface":"#eef1f5","inversePrimary":"#9fcaff","scrim":"#000000","shadow":"#000000","background":"#f7f9fd","onBackground":"#1a1b1f"},
    dark: {"primary":"#9fcaff","onPrimary":"#003258","primaryContainer":"#00497a","onPrimaryContainer":"#d2e4ff","secondary":"#b9c8dd","onSecondary":"#263141","secondaryContainer":"#3c4758","onSecondaryContainer":"#d5e4f9","tertiary":"#d7bee4","onTertiary":"#3d2946","tertiaryContainer":"#533f5f","onTertiaryContainer":"#f3daff","error":"#ffb4ac","onError":"#68000d","errorContainer":"#930019","onErrorContainer":"#ffdad5","surface":"#121317","onSurface":"#e0e3e6","surfaceDim":"#121317","surfaceBright":"#37393c","surfaceContainerLowest":"#0d0e11","surfaceContainerLow":"#1a1b1f","surfaceContainer":"#1e2022","surfaceContainerHigh":"#282a2e","surfaceContainerHighest":"#333539","surfaceVariant":"#43474f","onSurfaceVariant":"#c1c7d1","outline":"#8b919a","outlineVariant":"#43474f","inverseSurface":"#e0e3e6","inverseOnSurface":"#2f3034","inversePrimary":"#0062a0","scrim":"#000000","shadow":"#000000","background":"#121317","onBackground":"#e0e3e6"},
  },
};

/** The platform scheme slugs, in a stable order. */
export const platformSlugs = Object.keys(platformSchemes);

export default platformSchemes;
