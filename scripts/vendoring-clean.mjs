// Builds a clean consumer project for the vendoring check (docs/vendoring.md): copies the seam files,
// src/theme and src/components into an empty directory that has its own tsconfig (not the repo's), then
// the check type-checks it under the strict flags, once as is and once with allowImportingTsExtensions.
import {cpSync, existsSync, globSync, mkdirSync, readFileSync, statSync, symlinkSync, writeFileSync} from 'node:fs';
import {dirname, join, relative, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const SEAMS = ['rn.ts', 'a11y.ts', 'svg.ts', 'blur.tsx', 'webStyle.ts'];
// Ambient declarations nothing imports, but the seams rely on. Every helper a copied file imports (a11y-core.js,
// reducedMotion.ts, fontScale.js, isDev.js, ...) is found by following imports, see copyImports.
const AMBIENT = ['rn-web.d.ts'];
// Files that fail the strict flags today, or import one that does (tsc reports the error in the imported file
// too). Tracked in https://github.com/jonyfs/material-design/issues/99; remove an entry when its file is fixed.
// Everything not listed here, including every new component, is type-checked. The check fails when an entry
// no longer fails (stale allowlist entry), so the list can only shrink or be edited on purpose.
export const KNOWN_FAILING = [
  'src/components/charts/BarChart.tsx',
  'src/components/charts/CandlestickChart.tsx',
  'src/components/charts/ChordChart.tsx',
  'src/components/charts/CirclePackChart.tsx',
  'src/components/charts/ComboChart.tsx',
  'src/components/charts/DonutChart.tsx',
  'src/components/charts/FunnelChart.tsx',
  'src/components/charts/HexbinChart.tsx',
  'src/components/charts/LineChart.tsx',
  'src/components/charts/LollipopChart.tsx',
  'src/components/charts/RadarChart.tsx',
  'src/components/charts/ScatterChart.tsx',
  'src/components/charts/StackedAreaChart.tsx',
  'src/components/charts/TimelineChart.tsx',
  'src/components/charts/ViolinChart.tsx',
  'src/components/charts/WaffleChart.tsx',
  'src/components/collections/AppointmentCard.tsx',
  'src/components/collections/Banner.tsx',
  'src/components/collections/Countdown.tsx',
  'src/components/collections/Dialog.tsx',
  'src/components/collections/EmptyState.tsx',
  'src/components/collections/LoadingState.tsx',
  'src/components/collections/SnackbarHost.tsx',
  'src/components/core/Avatar.tsx',
  'src/components/core/FittedText.tsx',
  'src/components/core/StatusPill.tsx',
  'src/components/expressive/Calendar.tsx',
  'src/components/expressive/DatePicker.tsx',
  'src/components/expressive/ExpressiveTextField.tsx',
  'src/components/expressive/FabMenu.tsx',
  'src/components/expressive/LoadingIndicator.tsx',
  'src/components/expressive/MaterialShape.tsx',
  'src/components/expressive/SearchBar.tsx',
  'src/components/expressive/SplitButton.tsx',
  'src/components/expressive/TimePicker.tsx',
  'src/components/expressive/ToggleButton.tsx',
  'src/components/forms/Autocomplete.tsx',
  'src/components/forms/BusinessHoursEditor.tsx',
  'src/components/forms/ChipInput.tsx',
  'src/components/forms/MaskedField.tsx',
  'src/components/forms/NumberStepper.tsx',
  'src/components/forms/OTPInput.tsx',
  'src/components/forms/PasswordField.tsx',
  'src/components/forms/RangeSlider.tsx',
  'src/components/forms/Select.tsx',
  'src/components/forms/SignaturePad.tsx',
  'src/components/forms/Slider.tsx',
  'src/components/forms/StaffPicker.tsx',
  'src/components/forms/TextField.tsx',
  'src/components/forms/TimeSlotPicker.tsx',
  'src/components/futurist/ElasticPress.tsx',
  'src/components/futurist/OutsideFuturist.tsx',
  'src/components/navigation/AppBarRow.tsx',
  'src/components/navigation/AppBarWithSearch.tsx',
  'src/components/navigation/Breadcrumbs.tsx',
  'src/components/navigation/CommandPalette.tsx',
  'src/components/navigation/GroupedMenu.tsx',
  'src/components/navigation/ListDetailLayout.tsx',
  'src/components/navigation/Menu.tsx',
  'src/components/navigation/NavigationSuite.tsx',
  'src/components/navigation/Tabs.tsx',
  'src/components/sheets/BottomSheet.tsx',
  'src/components/sheets/SideSheet.tsx',
  'src/theme/VariantsGrid.tsx',
];

export const VARIANTS = [
  {name: 'strict', file: 'tsconfig.strict.json', ext: false},
  {name: 'strict+allowImportingTsExtensions', file: 'tsconfig.strict-ext.json', ext: true},
];

// Theme files a consumer must not copy: test and script helpers that import node:* and need Node types.
// docs/vendoring.md tells the consumer to skip them; a test checks each entry is real and really imports node:*.
export const NODE_ONLY = ['src/theme/catalogue-node.js'];

const keep = (src) => !/\.(stories|test|typecheck)\.[jt]sx?$/.test(src) && !/__fixtures__/.test(src)
  && !NODE_ONLY.some((f) => src.endsWith(f.slice(f.lastIndexOf('/'))) && /[\\/]theme[\\/]/.test(src));
const CODE = /\.(tsx?|jsx?)$/;
const RESOLVE_TRIES = ['', '.ts', '.tsx', '.js', '.jsx', '/index.ts', '/index.tsx', '/index.js', '/index.jsx'];

// The file a relative specifier points to, or null. A `.js` specifier may name a `.ts` or `.tsx` file.
function resolveSpecifier(fromFile, spec) {
  const base = resolve(dirname(fromFile), spec);
  const bases = /\.js$/.test(base) ? [base, base.replace(/\.js$/, '.ts'), base.replace(/\.js$/, '.tsx')] : [base];
  for (const b of bases) for (const t of RESOLVE_TRIES) {
    const p = b + t;
    if (existsSync(p) && statSync(p).isFile()) return p;
  }
  return null;
}

export function relativeImports(file) {
  const text = readFileSync(file, 'utf8');
  const specs = [];
  let code = ''; // the source with comments dropped and every string or template replaced by "" (so keywords stay visible)
  const IMPORT_CTX = /(?:\bfrom|\bimport|\brequire)\s*\(?\s*$/;
  for (let i = 0; i < text.length;) {
    const c = text[i];
    if (c === '/' && text[i + 1] === '/') { while (i < text.length && text[i] !== '\n') i++; continue; }
    if (c === '/' && text[i + 1] === '*') { const e = text.indexOf('*/', i + 2); i = e < 0 ? text.length : e + 2; continue; }
    if (c === '\'' || c === '"' || c === '`') {
      let j = i + 1, body = '', dynamic = false;
      while (j < text.length && text[j] !== c) {
        if (text[j] === '\\') { body += text[j + 1] ?? ''; j += 2; continue; }
        if (c === '`' && text[j] === '$' && text[j + 1] === '{') dynamic = true;
        if (c !== '`' && text[j] === '\n') break;
        body += text[j++];
      }
      if (IMPORT_CTX.test(code) && !dynamic && /^\.{1,2}(\/|$)/.test(body)) specs.push(body);
      code += '""';
      i = j + 1;
      continue;
    }
    code += c;
    i++;
  }
  return specs;
}

// The part of docs/vendoring.md under the heading of the copy list (up to the next heading), or ''.
export function listSection(markdown) {
  const m = /^#{2,4} Files a consumer copies besides components and theme\s*$/m.exec(markdown);
  if (!m) return '';
  const rest = markdown.slice(m.index + m[0].length);
  const next = /^#{1,4} /m.exec(rest);
  return next ? rest.slice(0, next.index) : rest;
}

// Everything the resolver copied that a consumer must take besides src/components and src/theme (the seams,
// helpers such as src/fontScale.js and src/isDev.js, repository files such as tokens/_hct.js). docs/vendoring.md
// must name each one by path; `pnpm check:vendoring --list` prints this set.
export function copiedOutsideComponents(dir) {
  return globSync('**/*', {cwd: dir})
    .filter((f) => !/^node_modules(\/|$)|^tsconfig\./.test(f) && !/^src\/(components|theme)\//.test(f) && /\.[a-z]+$/.test(f))
    .sort();
}

// A consumer copies the seams, the theme and the components, and whatever else they import from src/.
// Follow every relative import of a copied file and copy what it reaches, transitively, so a new top-level
// helper never breaks the check by being missing from a list. Theme code also reaches repository-level files
// (tokens/_hct.js), which are copied at the same relative path. An import that cannot be resolved throws.
function copyImports(dir, repo) {
  const queue = globSync('src/**/*', {cwd: dir}).filter((f) => CODE.test(f) && !f.endsWith('.d.ts'));
  const seen = new Set(queue);
  while (queue.length) {
    const rel = queue.pop();
    for (const spec of relativeImports(join(repo, rel))) {
      const target = resolveSpecifier(join(repo, rel), spec);
      if (!target) throw new Error(`vendoring check: ${rel} imports '${spec}', which does not resolve to a file in the repository`);
      const targetRel = relative(repo, target);
      if (targetRel.startsWith('..')) throw new Error(`vendoring check: ${rel} imports '${spec}', which is outside the repository`);
      if (seen.has(targetRel)) continue;
      seen.add(targetRel);
      mkdirSync(dirname(join(dir, targetRel)), {recursive: true});
      cpSync(target, join(dir, targetRel));
      if (CODE.test(targetRel)) queue.push(targetRel);
    }
  }
}

export function buildCleanProject(dir, repo = root) {
  mkdirSync(join(dir, 'src'), {recursive: true});
  for (const f of [...SEAMS, ...AMBIENT]) cpSync(join(repo, 'src', f), join(dir, 'src', f));
  cpSync(join(repo, 'src/theme'), join(dir, 'src/theme'), {recursive: true, filter: keep});
  cpSync(join(repo, 'src/components'), join(dir, 'src/components'), {recursive: true, filter: keep});
  copyImports(dir, repo);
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
    // Every copied .ts/.tsx file (components, theme, helpers they import), allowlisted ones included: the
    // allowlist is applied to the result (see analyse), so it can notice when an entry stops failing.
    // The theme .js files are roots too: a consumer who copies src/theme wholesale gets them, and the ones with
    // `// @ts-check` are type-checked.
    const files = globSync('src/**/*.{ts,tsx}', {cwd: dir}).concat(globSync('src/theme/*.js', {cwd: dir})).filter((f) => !f.endsWith('.d.ts')).sort();
    writeFileSync(join(dir, v.file), JSON.stringify({compilerOptions, include: [], files}, null, 2));
  }
}

// Turns tsc's error lines (paths relative to `dir`) into the check's verdict. A file "fails" when it has an
// error or imports (transitively) a file that has one: tsc reports the error in the imported file wherever
// it is pulled in, so the importer has to be on the allowlist as well.
//   problems  lines to print: errors in files that are not allowlisted
//   stale     allowlist entries that neither fail nor import a failing file: remove them
export function analyse(dir, errorLines, known = KNOWN_FAILING) {
  const errored = new Set();
  for (const l of errorLines) {
    const m = /^(src\/[^(]+)\(\d+,\d+\): error/.exec(l);
    if (m) errored.add(m[1]);
  }
  const files = globSync('src/**/*', {cwd: dir}).filter((f) => CODE.test(f));
  const imports = new Map(files.map((f) => [f, relativeImports(join(dir, f))
    .map((s) => resolveSpecifier(join(dir, f), s)).filter(Boolean).map((p) => relative(dir, p))]));
  const failing = new Set(errored);
  for (let changed = true; changed;) {
    changed = false;
    for (const f of files) {
      if (!failing.has(f) && imports.get(f).some((d) => failing.has(d))) { failing.add(f); changed = true; }
    }
  }
  const allow = new Set(known);
  const problems = [];
  for (const l of errorLines) {
    const m = /^(src\/[^(]+)\(/.exec(l);
    if (!m || !allow.has(m[1])) problems.push(l);
  }
  for (const f of failing) {
    if (!errored.has(f) && !allow.has(f) && /^src\/(components|theme)\//.test(f) && /\.tsx?$/.test(f)) {
      problems.push(`${f}: imports a file that fails the strict flags (${imports.get(f).filter((d) => failing.has(d)).join(', ')}); fix that file or add this one to KNOWN_FAILING`);
    }
  }
  const stale = known.filter((f) => !failing.has(f));
  return {problems, stale};
}
