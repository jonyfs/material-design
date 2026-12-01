// Builds a clean consumer project for the vendoring check (docs/vendoring.md): copies the seam files,
// src/theme and src/components into an empty directory that has its own tsconfig (not the repo's), then
// the check type-checks it under the strict flags, once as is and once with allowImportingTsExtensions.
import {cpSync, globSync, mkdirSync, symlinkSync, writeFileSync} from 'node:fs';
import {dirname, join} from 'node:path';
import {fileURLToPath} from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const SEAMS = ['rn.ts', 'a11y.ts', 'svg.ts', 'blur.tsx', 'webStyle.ts'];
// Helpers the seams import from beside them; a consumer copies these with the seams.
const SEAM_HELPERS = ['a11y-core.js', 'reducedMotion.ts', 'rnText.tsx', 'rn-web.d.ts'];
// Files that fail the strict flags today, or import one that does (tsc reports the error in the imported file
// too). Tracked in https://github.com/jonyfs/material-design/issues/99; remove an entry when its file is fixed.
// Everything not listed here, including every new component, is type-checked.
export const KNOWN_FAILING = [
  'src/components/charts/BarChart.tsx',
  'src/components/charts/CandlestickChart.tsx',
  'src/components/charts/ChartAxis.tsx',
  'src/components/charts/ChartTooltip.tsx',
  'src/components/charts/ChordChart.tsx',
  'src/components/charts/CirclePackChart.tsx',
  'src/components/charts/ComboChart.tsx',
  'src/components/charts/DonutChart.tsx',
  'src/components/charts/FunnelChart.tsx',
  'src/components/charts/Grade.tsx',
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
  'src/components/collections/Tooltip.tsx',
  'src/components/core/Avatar.tsx',
  'src/components/core/FittedText.tsx',
  'src/components/core/StatusPill.tsx',
  'src/components/expressive/Calendar.tsx',
  'src/components/expressive/Carousel.tsx',
  'src/components/expressive/DatePicker.tsx',
  'src/components/expressive/DockedToolbar.tsx',
  'src/components/expressive/ExpressiveNavBar.tsx',
  'src/components/expressive/ExpressiveTextField.tsx',
  'src/components/expressive/FabMenu.tsx',
  'src/components/expressive/LoadingIndicator.tsx',
  'src/components/expressive/MaterialShape.tsx',
  'src/components/expressive/SearchBar.tsx',
  'src/components/expressive/SegmentedList.tsx',
  'src/components/expressive/ShortNavigationBar.tsx',
  'src/components/expressive/SplitButton.tsx',
  'src/components/expressive/TimePicker.tsx',
  'src/components/expressive/ToggleButton.tsx',
  'src/components/expressive/Toolbar.tsx',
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
  'src/components/futurist/ChamferPanel.tsx',
  'src/components/futurist/DataReadout.tsx',
  'src/components/futurist/ElasticPress.tsx',
  'src/components/futurist/GlassSurface.tsx',
  'src/components/futurist/NeonCard.tsx',
  'src/components/futurist/OutsideFuturist.tsx',
  'src/components/futurist/VariableHeading.tsx',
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
    // Every copied component and theme .ts/.tsx file, so a type error anywhere in them fails the check.
    const copied = globSync('src/{components,theme}/**/*.{ts,tsx}', {cwd: dir}).filter((f) => !KNOWN_FAILING.includes(f) && !f.endsWith('.d.ts'));
    const files = [...SEAMS.map((f) => `src/${f}`), ...copied.sort()];
    writeFileSync(join(dir, v.file), JSON.stringify({compilerOptions, include: [], files}, null, 2));
  }
}
