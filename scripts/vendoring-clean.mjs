// Builds a clean consumer project for the vendoring check (docs/vendoring.md): copies the seam files,
// src/theme and src/components into an empty directory that has its own tsconfig (not the repo's), then
// the check type-checks it under the strict flags, once as is and once with allowImportingTsExtensions.
import {cpSync, mkdirSync, symlinkSync, writeFileSync} from 'node:fs';
import {dirname, join} from 'node:path';
import {fileURLToPath} from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const SEAMS = ['rn.ts', 'a11y.ts', 'svg.ts', 'blur.tsx', 'webStyle.ts'];
// Helpers the seams import from beside them; a consumer copies these with the seams.
const SEAM_HELPERS = ['a11y-core.js', 'reducedMotion.ts', 'rnText.tsx', 'rn-web.d.ts'];
const SAMPLE = ['src/components/buttons/Button.tsx', 'src/components/navigation/SegmentedButton.tsx'];

export const VARIANTS = [
  {name: 'strict', file: 'tsconfig.strict.json', ext: false},
  {name: 'strict+allowImportingTsExtensions', file: 'tsconfig.strict-ext.json', ext: true},
];

const keep = (src) => !/\.(stories|test|typecheck)\.[jt]sx?$/.test(src) && !/__fixtures__/.test(src);

export function buildCleanProject(dir) {
  mkdirSync(join(dir, 'src'), {recursive: true});
  for (const f of [...SEAMS, ...SEAM_HELPERS]) cpSync(join(root, 'src', f), join(dir, 'src', f));
  cpSync(join(root, 'src/theme'), join(dir, 'src/theme'), {recursive: true, filter: keep});
  cpSync(join(root, 'src/components'), join(dir, 'src/components'), {recursive: true, filter: keep});
  // The consumer's own node_modules, standing in for `pnpm add react react-native react-native-svg`.
  symlinkSync(join(root, 'node_modules'), join(dir, 'node_modules'), 'dir');
  for (const v of VARIANTS) {
    const compilerOptions = {
      target: 'ES2022', module: 'ESNext', moduleResolution: 'bundler', jsx: 'react-jsx',
      strict: true, allowJs: true, checkJs: false, skipLibCheck: true, noEmit: true, esModuleInterop: true,
      exactOptionalPropertyTypes: true, noUncheckedIndexedAccess: true, verbatimModuleSyntax: true,
      isolatedModules: true, noImplicitOverride: true, noImplicitReturns: true, noFallthroughCasesInSwitch: true,
      types: ['react', 'react-native'],
      ...(v.ext ? {allowImportingTsExtensions: true} : {}),
    };
    const files = [...SEAMS.map((f) => `src/${f}`), ...SAMPLE];
    writeFileSync(join(dir, v.file), JSON.stringify({compilerOptions, include: [], files}, null, 2));
  }
}
