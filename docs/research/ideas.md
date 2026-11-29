# Research: ideas for the M3 Storybook (2026-11-29)

Honest result: **about 150 items with a URL seen** in search results or opened pages (two research rounds, several agents), not 500.
Most repository pages were not opened, so **license = "n/v" (not verified)** unless stated.
Before copying any code: open the repo and confirm the license. Inspiration (docs, articles) does not mean copying code.

CMP = https://developer.android.com/reference/kotlin/androidx/compose/material3/package-summary (Apache-2.0, prior knowledge)

## 1. New components (recreate in RN; Compose M3 API as behavioral reference only)
High priority (M3 Expressive, not yet in the project):
- ToggleFloatingActionButton, ContainedLoadingIndicator, CircularWavyProgressIndicator (CMP)
- VerticalFloatingToolbar, FlexibleBottomAppBar, AppBarRow/AppBarColumn + AppBarOverflowIndicator (CMP)
- AppBarWithSearch, ExpandedFullScreenSearchBar (CMP)
- LargeFlexibleTopAppBar, MediumFlexibleTopAppBar, TwoRowsTopAppBar (CMP)
- ModalWideNavigationRail, adaptive NavigationSuite: https://developer.android.com/jetpack/androidx/releases/compose-material3
- VerticalSlider, VerticalDragHandle (CMP)
- DropdownMenuGroup/Popup, Checkable/SelectableDropdownMenuItem (expressive menus): https://9to5google.com/2025/11/22/material-3-expressive-menus/
- ScrollField/TimeScroll, VibrantTimePickerDialog (CMP)

Verify whether already covered: DismissibleNavigationDrawer/PermanentNavigationDrawer, SwipeToDismissBox, DateRangePicker, SecureTextField, ExposedDropdownMenuBox, RichTooltip, BadgedBox, Scrim, BottomSheetScaffold, TriStateCheckbox, tab rows, MaterialExpressiveTheme.

Wear OS (round screens, v2): TransformingLazyColumn https://android-developers.googleblog.com/2025/08/introducing-material-3-expressive-for-wear-os.html ; design language https://developer.android.com/design/ui/wear/guides/get-started/design-language

## 2. Themes and color
- Scheme variants beyond Tonal Spot: Vibrant, Expressive, Fidelity, Content, Monochrome, Neutral, Rainbow, Fruit Salad https://developer.android.com/develop/ui/views/theming/dynamic-colors (today only Tonal Spot is in the 101 palettes)
- Fidelity vs fixed tones: https://chromium.googlesource.com/external/github.com/material-foundation/material-color-utilities/+/91da30d89e70c3dc9575ec71a1ebe8874d881f29/concepts/scheme_generation.md
- Extra success/warning/info roles with base/on/container: https://ogs-gmbh.github.io/ngx-m3-themes/guide/custom-color-palettes ; expressive containers (Wear): https://developer.android.com/design/ui/wear/guides/styles/color/system
- Color-blind friendly: Okabe-Ito (categorical only) https://jfly.uni-koeln.de/color
- Pastel/dark theme inspiration: Catppuccin https://github.com/catppuccin/palette , Dracula, Rose Pine (https://hyperb1iss.github.io/opaline/themes/)
- Official base (Apache-2.0): https://github.com/material-foundation/material-color-utilities/ and https://github.com/material-foundation/material-theme-builder
- Generators and ports to study: MaterialKolor https://github.com/jordond/MaterialKolor , Monet https://github.com/Kyant0/Monet , matugen https://github.com/InioX/matugen , basetoken https://github.com/yacobolo/basetoken
- Tailwind token references (outside RN scope): materialwind, @md3tail/theme, tailwind-material-surfaces
- Codelabs: https://codelabs.developers.google.com/codelabs/apply-dynamic-color , https://developer.android.com/codelabs/m3-design-theming

## 3. Styles, motion and screens
- Expressive motion: spatial vs effects springs (fast/default/slow); container transform, shared axis, fade through https://developer.android.com/codelabs/material-motion-android ; https://github.com/material-components/material-components-android/blob/master/docs/theming/Motion.md
- Shape morphing (~35 shapes), 7-shape loading morph: https://9to5google.com/2025/05/16/material-3-expressive-loading-indicator/
- Variable / emphasized type: https://developer.android.com/design/ui/wear/guides/get-started/apply
- Canonical layouts (list-detail, supporting pane) and adaptive navigation/foldables: https://developer.android.com/develop/adaptive-apps/guides/canonical-layouts ; https://developer.android.com/design/ui/large-screens
- Accessibility: 48dp targets, font scale https://developer.android.com/training/wearables/accessibility
- Reference apps for new screens: https://github.com/android/compose-samples (Apache-2.0), https://github.com/RubyLichtenstein/Dogiz-Compose-Multiplatform (license n/v)
- No source found (not invented): glass/blur, bento, brutalism, OLED, gradients, seasonal themes.

## 4. RN libraries and repo/Storybook practices
- M3 libraries in RN (compare APIs): react-native-paper https://github.com/callstack/react-native-paper , md3-ui https://github.com/efoken/md3-ui , expo-material3-theme https://github.com/pchmn/expo-material3-theme
- Storybook web framework https://storybook.js.org/docs/get-started/frameworks/react-native-web-vite ; on-device https://storybookjs.github.io/react-native/docs/intro ; Vite setup https://dev.to/dannyhw/react-native-web-with-vite-1jg5
- Pages: https://storybook.js.org/docs/sharing/publish-storybook (permissions `contents: read`, `pages: write`, `id-token: write`)
- Versioning: changesets https://github.com/changesets/changesets
- Official Figma kit: https://material.io/blog/material-3-figma-design-kit (+ Penpot)

## Round 2: official sources read in full

### Google I/O 2026 (https://m3.material.io/blog/whats-new-at-io26, read 2026-11-29)
- **Expressive layout system**: adaptive scaffold (mobile, desktop, spatial), principles, grids, breakpoints, RTL, canonical examples.
- **New spacing system**: 8dp scale, tokens applied to margins, padding and gaps, adapting by device type and density. The project already has `md-sys-spacing-*`; compare and add density tokens.
- **Expressive lists and menus** (Android); **search and search app bar** ("contained" style with a persistent filled container).
- Guidance for **watches** (physics-based motion, arc text, edge-hugging containers) and **XR** (spatial panels, depth-based elevation).
- Material Android becomes **Compose-first**; Views is in maintenance mode.

### Compose Material 3 1.5.0 stable (https://m3.material.io/blog/compose-material-3-is-stable)
- Stable: split buttons, button groups, shape-morphing toggle buttons and chips, floating toolbars, wavy progress, nested menu, segmented list items.
- Expressive color schemes, shapes and motion are stable; **one brand font for the whole type scale**; better focus and keyboard navigation in pickers, sliders, scaffolds and navigation.
- Compose 1.13: stable flexbox and grid, native progressive blur. Behavioral reference only, not code.

### Likely gaps in the project (verify against `native/`)
Adaptive layout scaffold and density tokens; expressive lists and menus (nested menu); "contained" search; single brand font on the type scale; keyboard/focus handling in pickers and sliders.

### Verified licenses (LICENSE file opened)
| Project | License | Copy into an Apache-2.0 repo? |
|---|---|---|
| material-color-utilities (Google) | Apache-2.0 | yes |
| material-theme-builder, compose-samples | Apache-2.0 (template) | yes |
| Kyant0/Monet | Apache-2.0 | yes |
| react-native-paper, md3-ui, expo-material3-theme, MaterialKolor, catppuccin/palette | MIT | yes, keep the copyright notice |
| pub.dev material_3_expressive, m3e_buttons | MIT (Dart/Flutter) | porting reference only |
| matugen | GPL-2.0 | NO, inspiration only |
| basetoken | ISC on the page, LICENSE file not found | unconfirmed, inspiration only |
| material-web (Google) | Apache-2.0 per README (LICENSE returned 503) | yes, confirm the text first |

### material-web
Maintenance mode ("pending new maintainers"); v2.5.0 (Jul 2026) added expressive components only under `labs` (button, FAB, icon, split button), system stylesheets and a spacing stylesheet. Lit + Shadow DOM, not directly portable to RN. Reuse: `--md-sys-*` token names, the `var(--md-<comp>, <fallback>)` pattern, ripple/elevation/focus-ring separation. Not read: ripple, focus-ring, elevation (503).

### Figma
The provided file opened but is empty (a single blank page). Nothing to import. To use the official M3 kit, duplicate it into a file you own and share that link.

### Technical variants (MIT unless noted)
reanimated (springs), gesture-handler, skia (shaders, shape morph), react-native-haptic-feedback, FlashList (masonry), lottie-react-native (Apache-2.0), @gorhom/bottom-sheet, react-native-screens, expo-glass-effect (iOS 26+, license unconfirmed). Unverified leads: react-native-m3 (wavy progress and loading morph in RN), @m3e/react.
No open source found for: bento, neo-brutalist, OLED, RTL, high contrast, widgets, adaptive layouts beyond Google's guides.

### Stack and versions (npm registry, 2026-11-29; all MIT unless noted)
storybook and @storybook/react-native-web-vite 10.6.9 (RN >=0.72, RNW >=0.19, Vite >=5), addon-a11y/vitest/themes/docs 10.6.9, addon-designs 12.0.0, chromatic 18.15.3, @storybook/test-runner 0.26.1, storybook-i18n 10.1.2, @changesets/cli 3.1.0; react-native 0.88.1, react-native-web 0.21.4, expo 58.1.0, reanimated 4.8.0 + worklets 0.14.0, gesture-handler 3.5.0, @shopify/react-native-skia 2.14.0 (+ canvaskit-wasm 0.42.0, BSD-3), react-native-svg 15.16.1, expo-haptics 58.0.8, expo-blur 58.0.6, @gorhom/bottom-sheet 5.2.14. Viewport is built into Storybook (do not install the standalone package).

### Risks to resolve in a spike before promising
1. addon-vitest with react-native-web-vite is unconfirmed; fallback: test-runner (Playwright) over the build.
2. Reanimated on web runs as pure JS; needs the worklets Babel plugin via `pluginReactOptions.babel`; tight RN range (0.87 to 0.89).
3. Skia on web needs the CanvasKit WASM; may flash on first paint and make snapshots flaky. Fallback: react-native-svg for static shapes.
4. Blur becomes `backdrop-filter` on web; haptics is a no-op in most browsers (mock it); bottom sheet on web depends on Reanimated and RNGH.
5. GitHub Pages serves under `/material-design/`: set Vite `base`. Pin Node.
6. `exports` and the `react-native` field in package.json for Metro: verify before publishing.
7. Composition does not load addons normally; pin exact versions (Reanimated and worklets are tightly coupled).

## Suggested next step
v1 takes only items with an official source and no code copied from unknown licenses: scheme variants (via material-color-utilities, Apache-2.0), success/warning roles, and 8 to 10 expressive components recreated from scratch. Everything else is backlog.
