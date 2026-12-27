# Third-party notices

This project is licensed under the Apache License 2.0 (see [LICENSE](LICENSE) and [NOTICE](NOTICE)).
This file lists the third-party material it depends on and the license of each item. The package
table was generated from the license field of each package's registry metadata on 2026-12-27;
re-check it when dependencies change.

## npm packages

| Package | Version range | Role | License |
| --- | --- | --- | --- |
| react | ^19.3.0 | peer (consumer installs) | MIT |
| react-native | >=0.88.0 | peer (consumer installs) | MIT |
| react-native-svg | >=15.0.0 | peer (consumer installs) | MIT |
| @fontsource-variable/roboto-flex | ^5.3.2 | development only (Storybook fonts) | OFL-1.1 |
| @joshwooding/vite-plugin-react-docgen-typescript | 0.9.1 | development only | MIT |
| @storybook/addon-a11y | 11.1.0 | development only | MIT |
| @storybook/addon-docs | 11.1.0 | development only | MIT |
| @storybook/addon-mcp | 11.1.0 | development only | MIT |
| @storybook/addon-vitest | 11.1.0 | development only | MIT |
| @storybook/react-native-web-vite | 11.1.0 | development only | MIT |
| @types/react | 19.3.4 | development only | MIT |
| @vitest/browser-playwright | 5.1.2 | development only | MIT |
| @vitest/coverage-v8 | 5.1.2 | development only | MIT |
| material-symbols | ^0.51.0 | development only (Storybook fonts) | Apache-2.0 |
| playwright | 1.66.1 | development only | Apache-2.0 |
| react | 19.3.1 | development only | MIT |
| react-dom | 19.3.1 | development only | MIT |
| react-native | 0.89.1 | development only | MIT |
| react-native-svg | 15.16.2 | development only | MIT |
| react-native-web | 0.21.4 | development only | MIT |
| storybook | 11.1.0 | development only | MIT |
| storybook-addon-tag-badges | 4.1.2 | development only | MIT |
| typescript | 5.9.3 | development only | Apache-2.0 |
| typescript-7 (alias of typescript) | 7.0.2 | development only | Apache-2.0 |
| vite | 8.4.6 | development only | MIT |
| vitest | 5.1.2 | development only | MIT |

Peer packages are installed by the application that uses this library, not shipped with it.
Development-only packages are used to build the Storybook and are not part of the published package.

## Vendored source

| Code | Source | License | Notes |
| --- | --- | --- | --- |
| `src/theme/vendor/material-color-utilities` | [material-foundation/material-color-utilities](https://github.com/material-foundation/material-color-utilities) 0.4.0 (npm `@material/material-color-utilities`) | Apache-2.0 (Copyright 2021 Google LLC) | Compiled ES modules copied with their license headers; two import specifiers got a `.js` suffix. See `SOURCE.txt` and `LICENSE` in the folder. Vendored instead of added as a dependency because the package's extensionless imports do not load under `node --test`, and this repository's own `tokens/_hct.js` solver differs from the official one (up to 1 degree of hue, and many channel values at high chroma), which the Vibrant and Expressive variants need exactly. matugen (GPL-2.0) was not used. |

## Vendored agent skills

| Skill | Source | License | Notes |
| --- | --- | --- | --- |
| `.claude/skills/stories`, `.claude/skills/storybook-setup` | [storybookjs/storybook](https://github.com/storybookjs/storybook) tag `v10.6.9`, `code/lib/claude-plugin/skills` | MIT (Copyright (c) 2024 Storybook) | Copied verbatim; see `SOURCE.txt` and `LICENSE` in each folder. Pinned to the 10.6 line. |
| `.claude/skills/pr-reviewer`, `pr-fixer`, `pr-merge-fixer` (retired stub) | [jonyfs/pr-reviewer-fixer](https://github.com/jonyfs/pr-reviewer-fixer) 0.38.0 | MIT | Installed with `install.sh`. |

## Fonts and icons

| Asset | License | How it is used |
| --- | --- | --- |
| Roboto | Apache-2.0 | Loaded from Google Fonts at runtime. It is the fallback body and display face. |
| Material Symbols Outlined | Apache-2.0 | Icon font. Storybook bundles it from the `material-symbols` npm package (Apache-2.0); the library itself does not ship or import it. |
| Roboto Flex | SIL Open Font License 1.1 | Variable font for `VariableHeading`. Storybook bundles it from `@fontsource-variable/roboto-flex` (OFL-1.1); the library itself does not ship or import it. |
| Nunito Sans | SIL Open Font License 1.1 | Bundled by Storybook for its own interface in the built site. Not used by the components. |
| Google Sans, Google Sans Mono | Proprietary (Google only) | **Not distributed.** The font files are excluded from the repository and git ignores them. See [ATTRIBUTION.md](ATTRIBUTION.md). |

## Design references

| Source | License | Use |
| --- | --- | --- |
| [material-web](https://github.com/material-components/material-web) | Apache-2.0 | Material 3 token values v0.192, re-expressed. |
| [Contributor Covenant 2.1](https://www.contributor-covenant.org/version/2/1/code_of_conduct/) | CC BY 4.0 | Text of [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md), adapted by setting the contact method. |

## Original work

The PWA icon set in `.storybook/public/icons/` (`icon.svg`, `icon-maskable.svg` and the PNG, ICO and apple-touch files rendered from them) is original artwork made for this repository (a generated scalloped shape with a rotated rounded square and a dot, in the Material 3 baseline purple and pink). It uses no Google or Material Design logo, no third-party asset and no Google Sans. Licensed Apache-2.0 like the rest of the repository.

## Trademarks

Material Design, Google, Google Sans, Roboto and Material Symbols are marks or assets of Google LLC.
OAuth provider marks that may appear in sign-in examples belong to their owners; use each provider's
official asset and brand rules in a production app.
