# Font scale policy

Text follows the system font size everywhere: `allowFontScaling` stays on and no component turns it off.

## Dense controls are capped at 2x

Three controls are a fixed number of dp wide and the pill or cell is the whole affordance: `Chip`, `SearchBar` and
`OTPInput`. They spread `denseFontScale` (`src/fontScale.js`) on their text, which sets
`maxFontSizeMultiplier: 2`. 2x is the 200% that WCAG 1.4.4 (Resize text) asks for, so the cap never removes a
required size. Past it, a 56dp pill or a six-cell code no longer fits a 360dp phone.

Every other component has no cap. Prefer reflowing (wrapping, `minHeight`, scrolling) over capping.

## Boxes use `minHeight`

The M3 sizes (chip 32dp, search bar 56dp, code cell 56dp) are minimums. They are `minHeight`, so the box grows with
its text up to the cap instead of clipping it. A `List` row already works this way (56dp / 72dp minimum); its
headline clamp of 2 lines is a truncation by design, not a clip.

## Previewing

The Storybook toolbar has a Text scale global (1x, 1.5x, 2x). The web has no system font scale, so the toolbar
zooms the canvas, which scales every box in proportion. A story asserts the contract in code instead: the
`TextScale2x` stories check the computed `min-height` and that the text sits inside the box
(`src/testing/expectGrowsWithText.ts`).
