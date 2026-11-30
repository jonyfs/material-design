# Changelog

All notable changes are listed here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project follows
[Semantic Versioning](https://semver.org/) once it reaches 1.0.

## [Unreleased]

### Changed
- Touch targets: `Button` (xs 32dp, s 40dp) and plain `Chip` (32dp) now reach 48dp on the web too. react-native-web ignores `hitSlop`, so the pressable was only 32 or 40dp there. A new invisible `TouchTarget` child reaches 8dp (xs, Chip) or 4dp (s) above and below, vertical only, so layout does not move and neighbours in a row keep their own presses; in a column, keep at least 8dp between xs buttons. The slop maths is the shared `slopFor` in `src/components/targetSlop.ts`, with a unit test. New `Button` story `TouchTargetRuler`. `IconButton`, `Switch` and the other controls are not yet on the helper. (#61)
- Motion: `Skeleton`, `LoadingIndicator`, `LinearWavyProgress` and `ElasticRow` now read the shared `useReducedMotion()` instead of `window.matchMedia` once on mount. The preference is live on the web (turning it on with the page open stops the animation) and follows `AccessibilityInfo` on device, where these never reduced motion before. The matchMedia logic moved to `src/reducedMotion.ts`, with a unit test. New `ReducedMotion` stories for `Skeleton`, `LoadingIndicator` and `LinearWavyProgress`. (#54)
- Theme: the medium and high contrast levels are now ACTIVE in bundled apps and Storybook. Before, `contrastAdjust` looked for the colour engine on `globalThis` or `require`, found neither under Vite or Metro's ESM path, and returned the standard scheme, so `contrast="medium"`, `contrast="high"` and the OS preference did nothing there. `contrast.js` now imports the engine. Standard contrast output is byte-identical. If you set a contrast level and saw no change, you will see one now.
- Calendar: the default `locale` is now `'en'` (was `'pt-BR'`). Pass `locale="pt-BR"` to keep the Portuguese strings; `pt-BR` and `en` dictionaries are unchanged. Brazilian holidays are no longer the default: they were tied to the `pt-BR` default locale, so they now appear only with `locale="pt-BR"` or `holidays="BR"`. The web copy under `docs/components/src/calendar` now defaults to `'en'` too. New `rtl` prop mirrors chevrons, swipe and arrow keys.

- Forms: `PasswordField` show/hide toggle now reports `accessibilityState.expanded` instead of `checked` (it discloses the value, it is not a checkbox). Breaking for anything that read `checked` from it; the package is unpublished (0.0.0).
- Forms: default copy is now English everywhere. `MaskedField` says "This field is required" and "Example: ..." (was "Campo obrigatório." and "Ex.:"), and the Brazilian formats in `codeFormats.js` (CPF, CNPJ, CEP, phone, CNH, PIS/PASEP, voter ID, plate, CNJ, boleto) have English labels and hints. Pass `labels` to `MaskedField` to localise the generic copy.
- Forms: `OTPInput` cells shrink (min 28dp) so six cells fit a 360dp phone; before, the page scrolled sideways by 4px and the error text sat off screen.
- Forms: `PasswordField` toggle also sets `aria-expanded` on the web. `StaffPicker` is one tab stop with Arrow, Home and End keys (roving focus). Holding Space toggles once, via the shared `spaceKeyHandler`.
- Forms: the UK postcode mask no longer moves characters while typing; the space appears once the postcode is complete.
- Forms: `Switch`, `Slider`, `StaffPicker` and `TimeSlotPicker` expose `role` and `aria-*` on the web, and `Switch`, `StaffPicker` and `TimeSlotPicker` now activate on Space as well as Enter (they responded to Enter only). New optional props: `Slider.valueText`, `ChipInput.invalidText`, `Autocomplete.clearLabel`, `SignaturePad.labels`, `PasswordField.labels`, `TimeSlotPicker.labels.taken`.

### Added
- Futurist: each of the six components now states in its README (new Theme contract section) and in an `Outside the futurist theme` story whether it works under another theme (five yes, `NeonCard` partially), which tokens it reads and what happens when one is absent. New page Futurist, Theme contract with the overview, the method and the findings. The README line "Requires the `[data-theme=futurist]` scope" is removed: the React components read `useTheme()`, not the scope. Three README paragraphs that contradicted the code (glass scrim, chamfer edge overlay, `@property` axes) and the `GlassSurface` doc comments (no glow; `intensity` is not ignored) are corrected. No component behaviour changed. The `VariableHeading` story `OnPress` is now `Default`, so its id `futurist-variableheading--on-press` is now `futurist-variableheading--default`; update deep links.
- Theme: `ThemeProvider` takes `variant` (tonalSpot, neutral, vibrant, expressive, fidelity, content, monochrome, rainbow, fruitSalad) and `seed`. The default is unchanged. The variant engine (vendored material-color-utilities, Apache-2.0) is loaded with `import()` only when a variant is asked for. A bad variant or seed warns once and falls back to the default scheme.
- Theme: `success`, `warning` and `info` roles (base, on, container, on container) in every theme, as `colors.success`, `colors.onSuccessContainer` and so on, and as `--md-sys-color-success*` variables. Text on them is at least 4.5:1 at every contrast level.
- Imported the Material Design 3 Expressive system: theme provider, 101 color schemes, 100 components.
- Storybook 10 with a theme, mode and contrast toolbar, published to GitHub Pages.
- Review loop with `pr-reviewer`, `pr-fixer` and `pr-merge-fixer`.
