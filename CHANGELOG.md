# Changelog

All notable changes are listed here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project follows
[Semantic Versioning](https://semver.org/) once it reaches 1.0.

## [Unreleased]

### Changed
- Calendar: the default `locale` is now `'en'` (was `'pt-BR'`). Pass `locale="pt-BR"` to keep the Portuguese strings; `pt-BR` and `en` dictionaries are unchanged. Brazilian holidays are no longer the default: they were tied to the `pt-BR` default locale, so they now appear only with `locale="pt-BR"` or `holidays="BR"`. The web copy under `docs/components/src/calendar` now defaults to `'en'` too. New `rtl` prop mirrors chevrons, swipe and arrow keys.

### Added
- Imported the Material Design 3 Expressive system: theme provider, 101 color schemes, 100 components.
- Storybook 10 with a theme, mode and contrast toolbar, published to GitHub Pages.
- Review loop with `pr-reviewer`, `pr-fixer` and `pr-merge-fixer`.
