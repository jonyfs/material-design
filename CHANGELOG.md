# Changelog

All notable changes are listed here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project follows
[Semantic Versioning](https://semver.org/) once it reaches 1.0.

## [Unreleased]

### Changed
- Calendar: the default `locale` is now `'en'` (was `'pt-BR'`). Pass `locale="pt-BR"` to keep the Portuguese strings; `pt-BR` and `en` dictionaries are unchanged. Brazilian holidays are no longer the default: they were tied to the `pt-BR` default locale, so they now appear only with `locale="pt-BR"` or `holidays="BR"`. The web copy under `docs/components/src/calendar` now defaults to `'en'` too. New `rtl` prop mirrors chevrons, swipe and arrow keys.

- Forms: `PasswordField` show/hide toggle now reports `accessibilityState.expanded` instead of `checked` (it discloses the value, it is not a checkbox). Breaking for anything that read `checked` from it; the package is unpublished (0.0.0).
- Forms: default copy is now English everywhere. `MaskedField` says "This field is required" and "Example: ..." (was "Campo obrigatório." and "Ex.:"), and the Brazilian formats in `codeFormats.js` (CPF, CNPJ, CEP, phone, CNH, PIS/PASEP, voter ID, plate, CNJ, boleto) have English labels and hints. Pass `labels` to `MaskedField` to localise the generic copy.
- Forms: `OTPInput` cells shrink (min 28dp) so six cells fit a 360dp phone; before, the page scrolled sideways by 4px and the error text sat off screen.
- Forms: `PasswordField` toggle also sets `aria-expanded` on the web. `StaffPicker` is one tab stop with Arrow, Home and End keys (roving focus). Holding Space toggles once, via the shared `spaceKeyHandler`.
- Forms: the UK postcode mask no longer moves characters while typing; the space appears once the postcode is complete.
- Forms: `Switch`, `Slider`, `StaffPicker` and `TimeSlotPicker` expose `role` and `aria-*` on the web, and `Switch`, `StaffPicker` and `TimeSlotPicker` now activate on Space as well as Enter (they responded to Enter only). New optional props: `Slider.valueText`, `ChipInput.invalidText`, `Autocomplete.clearLabel`, `SignaturePad.labels`, `PasswordField.labels`, `TimeSlotPicker.labels.taken`.

### Added
- Imported the Material Design 3 Expressive system: theme provider, 101 color schemes, 100 components.
- Storybook 10 with a theme, mode and contrast toolbar, published to GitHub Pages.
- Review loop with `pr-reviewer`, `pr-fixer` and `pr-merge-fixer`.
