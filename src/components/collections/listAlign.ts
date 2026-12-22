/**
 * Whether a row's text runs past two lines, from its measured height: the slots then align to the top instead of the
 * centre. The bar is two and a quarter headline lines, between the tallest two-line block (a wrapped headline) and the
 * shortest three-line one (overline, headline, supporting). `fontScale` is the system text size, which scales the lines.
 */
export function passesTwoLines(textHeight: number, headlineLineHeight = 24, fontScale = 1): boolean {
  return textHeight > headlineLineHeight * fontScale * 2.25;
}
