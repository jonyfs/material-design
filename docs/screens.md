# Screen examples

`src/screens/` holds full-page example screens, shown in Storybook under `Screens/Gallery` in a 390x844 phone frame that follows the theme, mode and contrast toolbar.

## Provenance

The screens are React Native re-creations of layouts from the screen templates (`.dc.html`) of the Claude Design artifact for this design system. Only the layout ideas were reused. The web templates do not render in React Native Storybook, so each screen was rewritten from scratch using this repo's components and `useTheme()` tokens. The raw template files are not committed.

## Ported

AuthLogin, WeatherNow, MusicPlayer, ChatThread, SmartHome, FinanceOverview.

## Changes from the originals

- All text is English (originals had Portuguese strings and currency).
- Real third-party brand marks (OAuth provider logos) are replaced by generic passkey and single sign-on buttons.
- No CDN references and no proprietary fonts.
- Colors, shape and type come from theme tokens only.

## Not ported yet

Remaining templates (email-inbox, ride-booking, social-feed, product-landing, and others) were skipped for now: they need wide-layout or map/chart compositions that deserve their own pass.
