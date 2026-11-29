# Screen examples

`src/screens/` holds full-page example screens, shown in Storybook under `Screens/Gallery` (one story per screen) and `Screens/Overview` (a responsive grid of scaled thumbnails that link to each story, 1 column on phones up to 4 on wide desktops). Both follow the theme, mode and contrast toolbar.

## Responsive frame

`ScreenFrame` picks a mode from the window size (pure helpers in `src/screens/frame-size.js`, covered by `pnpm test`):

- Below 600dp wide, or below 480dp tall (landscape phones), the screen fills the window edge to edge with safe-area insets and scrolls vertically inside. There is no fake device bezel.
- Otherwise a centered device frame is shown. It scales down with a transform to fit the window and never scales up.
- The `device` arg selects the preset: `auto` (full-bleed on phones, compact phone 390x844 elsewhere), `compact`, `large` (430x932), `tabletPortrait` (768x1024) and `tabletLandscape` (1280x800).
- Screens reflow with `useScreenLayout(device)`: ChatThread and FinanceOverview switch to two panes at 840dp and wider (see the `...Expanded` stories).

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
