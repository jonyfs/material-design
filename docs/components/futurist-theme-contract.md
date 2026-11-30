# Futurist components outside the futurist theme

The six futurist components (`ChamferPanel`, `DataReadout`, `ElasticPress`, `GlassSurface`, `NeonCard`, `VariableHeading`) can be used in an app that ships its own theme. This page states, for each one, whether that works, what it needs from the theme, and where to see it: every component has an `Outside the futurist theme` story that renders light and dark side by side under a non-futurist theme.

## How to read the verdict

- **yes**: renders in full, text reaches 4.5:1, and it needs only the colour roles that every theme defines.
- **partially**: renders and is legible, but a signature effect depends on something the theme or the app has to supply.
- **no**: breaks, renders nothing, or is unreadable. No component is in this class.

## Verdicts

| Component | Outside futurist | Why |
| --- | --- | --- |
| `ChamferPanel` | **yes** | Reads two roles that every theme defines. The fill is tonal, so use `edge` to outline it. |
| `DataReadout` | **yes** | Reads colour roles only. The monospace face is a fixed fallback in every theme, futurist included. |
| `ElasticPress` | **yes** | Reads no theme token at all. It only animates its children. |
| `GlassSurface` | **yes** | Blur, tint and edge render under every theme. It needs hex or rgb colours and something behind it to blur. |
| `NeonCard` | **partially** | Fill, border and text are fine under any theme. The glow reads as emitted light only on a dark surface. |
| `VariableHeading` | **yes** | Reads `onSurface` only. It needs the Roboto Flex font, which is an app asset and not a theme token. |

## Why the old claim was wrong

The six READMEs said "Requires the `[data-theme="futurist"]` scope". That describes the CSS version of the layer. The React components do not read `data-theme` or any CSS variable: they read `useTheme()`, which `ThemeProvider` resolves from a scheme object, and `ThemeProvider` writes no `data-theme` scope. So under a provider with another theme, the components take that theme's roles. The futurist look (neon on black) comes from the `futurist` scheme values, not from the components.

## The futurist scheme, stated accurately

- `src/theme/schemes/futurist.js` exports `{light: scheme, dark: scheme}`: the same object by reference, 41 roles. Asking for light mode returns the dark OLED scheme.
- Four surface roles are pure black (`#000000`): `background`, `surface`, `surfaceDim` and `surfaceContainerLowest`. Seven more roles are `#000000` too, all foregrounds or shadows: `onPrimary`, `onSecondary`, `onTertiary`, `onError`, `inverseOnSurface`, `shadow` and `scrim` (11 in all). The containers are near-black blues (`#070a0d` to `#1a242e`), and `ChamferPanel` and `NeonCard` paint containers.
- It is single-mode only for the default `tonalSpot` variant. The `success`, `warning` and `info` roles are added per mode by the resolver, so 12 roles differ between light and dark even there. Any other `variant` regenerates the scheme from the futurist seed `#00E5FF` and gives a real light and dark pair (for example `vibrant`: surface `#eefcff` in light, `#091517` in dark). Medium and high contrast change both modes the same way.

## Method

- Source read for every theme read: `useTheme().colors.*`, `typescale`, `elevation`, `BlurView`, hard-coded colours, shadows, filters and font axes.
- Whole catalogue, in node: the 101 palettes in both modes (202 pairs) against the pure functions in `glass.js` and WCAG contrast. Accent, label and text roles reach 4.5:1 on their surfaces in all pairs except 3 (`primary` on `surfaceContainer`, citron, ensign and delft, light). The glass tint at `intensity` 40 sits at 0.72 or 0.73 opacity everywhere.
- Static build in a real browser (Chrome, headless): each Outside story under baseline, saffron (warm, orange seed) and obsidian (near-black seed), light and dark in the same page, at standard and high contrast, and baseline with the vibrant variant. A console hook was installed before the page scripts ran; axe-core 4.14.1 (local copy) ran after the page settled for 1.8 s.
- Results: no console error or warning under reduced motion; no axe violation; axe could not decide colour contrast for text over the SVG fill (`ChamferPanel`) and over the translucent glass layers (`GlassSurface`), so those were computed from the rendered colours instead (glass label at least 4.5:1 over every stripe of the story backdrop).

## Per component

### ChamferPanel

Draws an SVG bevel filled with `surfaceContainer`, optionally stroked with `primary`. Both roles exist in all 101 palettes in both modes, and nothing else is read. Measured under baseline, saffron and obsidian, light and dark, at standard and high contrast, and under the vibrant variant: the polygon, the cut corners and the 1px stroke render, and the console stays clean. The fill is about 1.1:1 against the surface in every theme, futurist included (`#0b1015` on `#000`), so without `edge` the panel is read by its cut corners and its content, not by a visible fill.

| Token or dependency | Used for | Fallback outside futurist | Effect when absent |
| --- | --- | --- | --- |
| `colors.surfaceContainer` | Fill of the bevel polygon | None needed: every palette and mode defines it | No fill: the panel is invisible and only the children show |
| `colors.primary` | Stroke of the bevel when `edge` is set | None needed: every palette defines it | No stroke colour: `edge` draws nothing |
| `onLayout` + `react-native-svg` (`src/svg`) | Draws the polygon at the measured size | Theme independent | Nothing is drawn until the first layout pass, so the first frame has no fill |
| Children text colour | Legibility of the content | The caller sets it: use `colors.onSurface` | Text over `surfaceContainer` is 4.5:1 or better in all 202 palette and mode pairs |

Not read: No `data-theme`, no CSS variable, no glow, no blur.

### DataReadout

Value, label, unit and trend take their colours from `primary`, `secondary`, `tertiary`, `error` and `onSurfaceVariant`. Measured under three non-futurist themes, light and dark, standard and high contrast: all text is legible and tabular figures hold. Computed over the whole catalogue, the four accents and `onSurfaceVariant` reach 4.5:1 on `surface` in all 202 palette and mode pairs. Inside a `ChamferPanel` the `primary` value falls under 4.5:1 on `surfaceContainer` in 3 pairs: citron light (4.14), ensign light (4.44) and delft light (4.48). On the glass tint (`surfaceContainerHigh`) `primary` falls under 4.5:1 in 4 light pairs: citron 3.92, ensign 4.23, delft 4.25 and cardinal 4.45.

| Token or dependency | Used for | Fallback outside futurist | Effect when absent |
| --- | --- | --- | --- |
| `colors[accent]` (`primary`, `secondary`, `tertiary`, `error`) | Value colour | `colors.primary` when the accent role is missing | Value renders in `primary` |
| `colors.onSurfaceVariant` | Label and unit | None needed: every palette defines it | Label and unit lose their colour and inherit the platform default |
| `colors.tertiary` and `colors.error` | Trend up and trend down | None needed | The trend line loses its colour |
| `typescale.mono.fontFamily` | Monospace face | `ui-monospace, monospace` on web, `Menlo` on native | Always the fallback: no theme defines `typescale.mono` (see the finding in the overview) |
| `fontVariant: tabular-nums` | Stable digit width | Theme independent | Digits jitter when the value changes |

Not read: No `data-theme`, no CSS variable, no glow.

### ElasticPress

`ElasticRow` and `ElasticPress` wrap children in animated views and add press detection. They call neither `useTheme` nor any colour. Measured under saffron with motion enabled, pressing a child with the pointer scaled its wrapper to 0.93 and releasing returned it to 1. With motion enabled, `ElasticRow` (not the single `ElasticPress`) logs one `useNativeDriver` warning from `Animated`; it also appears inside futurist, and it is absent when the OS asks for reduced motion, because nothing animates. What a theme changes is the children (here a tonal `Button`), which carry their own roles.

| Token or dependency | Used for | Fallback outside futurist | Effect when absent |
| --- | --- | --- | --- |
| None | The component reads no token | Not applicable | Not applicable |
| `prefers-reduced-motion` (web) | Turns the spring off | Theme independent | The spring runs |
| DOM pointer and key listeners (web), touch props (native) | Press detection | Theme independent | No press animation |

Not read: No `useTheme`, no `data-theme`, no CSS variable, no colour.

### GlassSurface

The blur layer is a `backdrop-filter` that does not depend on the theme, the tint is `surfaceContainerHigh`, and the contrast floor in `glass.js` is computed from `onSurface` and the tint. Measured under baseline, saffron and obsidian, light and dark: `backdrop-filter: blur(10px) saturate(1.5)` is present at `intensity` 40, the tint sits at 0.72 or 0.73 opacity, and the label keeps at least 4.5:1 over the worst stripe of the story backdrop. Across the catalogue the tint opacity at `intensity` 100 is 0.57 to 0.73 (0.64 in futurist), so the panel is never more transparent than that. The hairline `outlineVariant` is 1.6 to 2.0:1 against the surface in every theme, futurist included: decorative, not a boundary.

| Token or dependency | Used for | Fallback outside futurist | Effect when absent |
| --- | --- | --- | --- |
| `colors.surfaceContainerHigh` | Tint layer above the blur | None needed: every palette defines it | No tint: the blur shows but the label has no guaranteed contrast |
| `colors.onSurface` + the tint | Input of the contrast floor (`glassLayers`) | A colour that is not hex, `rgb()` or a basic name makes the floor 1: the tint is fully opaque and the blur is invisible | Opaque tint: legible, no glass look |
| `colors.outlineVariant` or `colors.primary` (`prism`) | Edge hairline | None needed. `primary` on the tint (`surfaceContainerHigh`) is under 4.5:1 in 4 light pairs: citron 3.92, ensign 4.23, delft 4.25, cardinal 4.45; it matters only if you put `primary` text on the glass | No visible edge |
| `elevation.level3` | Shadow when `float` is set | Black shadow from the token, in every theme | No lift; on a dark surface a black shadow is nearly invisible |
| `BlurView` seam (`src/blur`) | `backdrop-filter` on web | On native the default seam is a plain translucent view: no real blur until you swap in a native blur library | Tint only |
| A busy backdrop behind the panel | Gives the blur something to blur | Supplied by the app | Over a flat colour the glass looks like a plain card |

Not read: No `data-theme`, no CSS variable. The `tint="dark"` prop passed to `BlurView` is hard-coded and ignored on web; it is untested on native under a light theme.

### NeonCard

The card paints `surfaceContainerLow`, borders and glows in the accent role, and never touches the text colour. Measured under baseline, saffron and obsidian, light and dark, standard and high contrast: the box shadow `0 0 16px` at 0.55 opacity in the accent colour is present in every case and the card is legible. In dark mode it reads as light being emitted. In light mode the same shadow reads as a soft coloured drop shadow, because a light-on-light halo has nothing to glow against. The fill is only 1.05 to 1.09:1 against the surface in every theme (1.06 in futurist), so the border carries the shape. The three accents keep 4.5:1 on `surfaceContainerLow` in every pair but one: `primary` in citron light, 4.37:1.

| Token or dependency | Used for | Fallback outside futurist | Effect when absent |
| --- | --- | --- | --- |
| `colors[accent]` (`primary`, `secondary`, `tertiary`) | Border and shadow colour | `colors.primary` when the accent role is missing | Border and glow fall back to `primary` |
| `colors.surfaceContainerLow` | Card fill | None needed: every palette defines it | No fill: the card is transparent |
| Dark surface behind the card | Makes the shadow read as light | Supplied by the app | Light surface: the glow reads as a coloured drop shadow |
| `shadowColor`, `shadowOpacity`, `shadowRadius` (RN) | The glow itself | On web: `box-shadow`. iOS: native shadow. Android: unverified here. React Native documents `elevation` as a fixed dark shadow and `shadowColor` as honoured only on newer API levels, and shadow opacity and radius are not applied by `elevation`, so the glow may not appear | No glow, the border remains |
| Children text colour | Legibility of the content | The caller sets it: use `colors.onSurface` | Text over `surfaceContainerLow` is 4.5:1 or better in all 202 palette and mode pairs |

Not read: No `data-theme`, no CSS variable, no blur.

### VariableHeading

The heading takes its colour from `onSurface`, and on web asks for the family `Roboto Flex` with `font-variation-settings`. Nothing about the weight, width and slant axes comes from the theme. Measured under three non-futurist themes, light and dark: the text is legible and the axes are applied. Whether the axes show depends on the host loading `Roboto Flex`, exactly as inside futurist.

| Token or dependency | Used for | Fallback outside futurist | Effect when absent |
| --- | --- | --- | --- |
| `colors.onSurface` | Heading colour | None needed: every palette defines it | Heading inherits the platform text colour |
| `typescale.brand.fontFamily` | Fallback family after `Roboto Flex` | `sans-serif` | Always `sans-serif`: no theme defines `typescale.brand` (see the finding in the overview) |
| Font family `Roboto Flex` (variable, wght, wdth, slnt) | Axis animation on web | The app must load it (Storybook does, see `.storybook/fonts.css`) | Renders at one weight in the fallback font |
| `fontWeight` steps (native) | Snaps to one of nine weights, no `wdth` or `slnt` | Theme independent | Not applicable |

Not read: No `data-theme`, no CSS variable.

## Findings

These are reported, not fixed, because this change declares and demonstrates; it does not touch the components.

- `DataReadout` reads `typescale.mono.fontFamily` and `VariableHeading` reads `typescale.brand.fontFamily`, but no theme defines either (the faces live in `typeface.mono` and `typeface.brand`). The fallbacks are always used, in futurist too: `ui-monospace, monospace` and `sans-serif`.
- With motion enabled, `ElasticRow` logs one `Animated: useNativeDriver is not supported` warning on web; the single `ElasticPress` does not. It happens inside futurist as well, and is hidden when the OS asks for reduced motion.
- `GlassSurface` passes a hard-coded `tint="dark"` to `BlurView`. Ignored on web; unverified on native under a light theme. `float` adds only the `elevation.level3` black shadow, not the glow that the JSDoc of `GlassSurface.tsx` and `GlassSurface.d.ts` described. Both comments are corrected here (comments only). The old `.d.ts` also said `intensity` is ignored by the fallback, which has not been true since intensity drives blur and tint.
- Old README text contradicted the code and was corrected here: the opaque scrim under the glass tint (replaced by the contrast floor), the fill-plus-overlay edge on `ChamferPanel` (it is a real SVG stroke), and the `@property` axes and `as` prop on `VariableHeading` (neither exists).
- `NeonCard` source comment says Android gets a stronger border and no elevation; there is no platform branch, the glow props are always applied.
