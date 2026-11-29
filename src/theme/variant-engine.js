// @ts-check
/**
 * The variant engine, as one module so it can be loaded on demand.
 *
 * Everything that reaches `./vendor/material-color-utilities` hangs off this file. `resolve.js` never imports it
 * statically: `ThemeProvider` loads it with `import()` the first time a non-default variant is asked for (or a
 * scheme without status roles has to derive them), so a bundle that only uses the default theme does not carry it.
 */
export {generateVariant, harmonizeHex} from './variants.js';
export {semanticRoles} from './semantic-roles.js';
