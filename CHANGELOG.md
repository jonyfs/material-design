# Changelog

All notable changes are listed here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project follows
[Semantic Versioning](https://semver.org/) once it reaches 1.0.

## [Unreleased]

### Changed
- Calendar: the default `locale` is now `'en'` (was `'pt-BR'`). Pass `locale="pt-BR"` to keep the Portuguese strings; `pt-BR` and `en` dictionaries are unchanged. New `rtl` prop mirrors chevrons, swipe and arrow keys.

### Added
- Imported the Material Design 3 Expressive system: theme provider, 101 color schemes, 100 components.
- Storybook 10 with a theme, mode and contrast toolbar, published to GitHub Pages.
- Review loop with `pr-reviewer`, `pr-fixer` and `pr-merge-fixer`.
