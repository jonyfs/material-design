# Changelog

All notable changes are listed here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project follows
[Semantic Versioning](https://semver.org/) once it reaches 1.0.

## [Unreleased]

### Changed
- Theme: the medium and high contrast levels are now ACTIVE in bundled apps and Storybook. Before, `contrastAdjust` looked for the colour engine on `globalThis` or `require`, found neither under Vite or Metro's ESM path, and returned the standard scheme, so `contrast="medium"`, `contrast="high"` and the OS preference did nothing there. `contrast.js` now imports the engine. Standard contrast output is byte-identical. If you set a contrast level and saw no change, you will see one now.
- Calendar: the default `locale` is now `'en'` (was `'pt-BR'`). Pass `locale="pt-BR"` to keep the Portuguese strings; `pt-BR` and `en` dictionaries are unchanged. Brazilian holidays are no longer the default: they were tied to the `pt-BR` default locale, so they now appear only with `locale="pt-BR"` or `holidays="BR"`. The web copy under `docs/components/src/calendar` now defaults to `'en'` too. New `rtl` prop mirrors chevrons, swipe and arrow keys.

- Forms: `PasswordField` show/hide toggle now reports `accessibilityState.expanded` instead of `checked` (it discloses the value, it is not a checkbox). Breaking for anything that read `checked` from it; the package is unpublished (0.0.0).
- Forms: default copy is now English everywhere. `MaskedField` says "This field is required" and "Example: ..." (was "Campo obrigatório." and "Ex.:"), and the Brazilian formats in `codeFormats.js` (CPF, CNPJ, CEP, phone, CNH, PIS/PASEP, voter ID, plate, CNJ, boleto) have English labels and hints. Pass `labels` to `MaskedField` to localise the generic copy.
- Forms: `OTPInput` cells shrink (min 28dp) so six cells fit a 360dp phone; before, the page scrolled sideways by 4px and the error text sat off screen.
- Forms: `PasswordField` toggle also sets `aria-expanded` on the web. `StaffPicker` is one tab stop with Arrow, Home and End keys (roving focus). Holding Space toggles once, via the shared `spaceKeyHandler`.
- Forms: the UK postcode mask no longer moves characters while typing; the space appears once the postcode is complete.
- Forms: `Switch`, `Slider`, `StaffPicker` and `TimeSlotPicker` expose `role` and `aria-*` on the web, and `Switch`, `StaffPicker` and `TimeSlotPicker` now activate on Space as well as Enter (they responded to Enter only). New optional props: `Slider.valueText`, `ChipInput.invalidText`, `Autocomplete.clearLabel`, `SignaturePad.labels`, `PasswordField.labels`, `TimeSlotPicker.labels.taken`.

### Added
- Collections: `Countdown` takes `since` (count up, elapsed `m:ss`) instead of `endsAt`; same format and icon, live region once a minute, no `warnBelow` colour, progress bar or `onExpired`. `endsAt` is now optional in the types; the countdown API is otherwise unchanged. Passing both or neither warns.
- Forms: `OTPInput` takes `variant="single"` (one visible field, letter spacing, `oneTimeCode` autofill) as an alternative to the cells; `onComplete`, `length` and the accessible name that announces the length are unchanged. The default `cells` variant is unchanged.
- Collections: `SnackbarHost` and `useSnackbar()`, one visible snackbar at a time with a priority queue (error before success), same-id updates, per-screen scoped messages and a live region that stays mounted. `Snackbar` itself is unchanged. Queue rules are pure and unit tested.
- Collections: `LoadingState` and `ErrorState`, the page-level loading, slow (after `slowAfterMs`) and failed states built from `Skeleton`, `Banner` and `Button`, with a polite status region that follows the phase. The phase rule is pure and unit tested.
- Core: `CopyableText`, a read-only identifier with a 48dp copy button. A polite status region mounted from the first render announces "Copied" (or "Could not copy"); the button wraps below the text at large font sizes. Defaults are English and every word is a prop. Copy logic is in `clipboard.js` (unit tested).
- Navigation: `ListDetailLayout`, the canonical list-detail layout. Two panes with a divider from `breakpoint` (840dp) up, one pane with a back row below it; focus moves to the detail when it opens and back to the list on close. Mode and focus rules are pure and unit tested.
- Core: `FittedText`, single-line text that steps down a ladder of type-scale roles (default displaySmall to titleLarge) until it fits, then truncates with an ellipsis. The choice is the pure `pickRole` (unit tested); the real text is measured, so system font scale is honoured.
- Core: `SpokenText` (text shown differs from text announced) and `ScreenReaderOnly` / `VisuallyHidden` (text only assistive technology reads). Native uses `accessibilityLabel`, the web uses `aria-hidden` plus a clipped 1dp node, so there is no layout shift.
- Core: `StatusPill`, a compact non-interactive status label with a tone (neutral, success, warning, error, info) and an optional icon, drawn only from theme container roles. The accessible name is the label.
- Futurist: each of the six components now states in its README (new Theme contract section) and in an `Outside the futurist theme` story whether it works under another theme (five yes, `NeonCard` partially), which tokens it reads and what happens when one is absent. New page Futurist, Theme contract with the overview, the method and the findings. The README line "Requires the `[data-theme=futurist]` scope" is removed: the React components read `useTheme()`, not the scope. Three README paragraphs that contradicted the code (glass scrim, chamfer edge overlay, `@property` axes) and the `GlassSurface` doc comments (no glow; `intensity` is not ignored) are corrected. No component behaviour changed. The `VariableHeading` story `OnPress` is now `Default`, so its id `futurist-variableheading--on-press` is now `futurist-variableheading--default`; update deep links.
- Theme: `ThemeProvider` takes `variant` (tonalSpot, neutral, vibrant, expressive, fidelity, content, monochrome, rainbow, fruitSalad) and `seed`. The default is unchanged. The variant engine (vendored material-color-utilities, Apache-2.0) is loaded with `import()` only when a variant is asked for. A bad variant or seed warns once and falls back to the default scheme.
- Theme: `success`, `warning` and `info` roles (base, on, container, on container) in every theme, as `colors.success`, `colors.onSuccessContainer` and so on, and as `--md-sys-color-success*` variables. Text on them is at least 4.5:1 at every contrast level.
- Imported the Material Design 3 Expressive system: theme provider, 101 color schemes, 100 components.
- Storybook 10 with a theme, mode and contrast toolbar, published to GitHub Pages.
- Review loop with `pr-reviewer`, `pr-fixer` and `pr-merge-fixer`.
